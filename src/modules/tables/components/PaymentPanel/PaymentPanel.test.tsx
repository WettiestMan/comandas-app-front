import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PaymentPanel } from '@/modules/tables/components/PaymentPanel/PaymentPanel'
import type { Account, PaymentMethodRef } from '@/modules/tables/types'
import { AppOperationError } from '@/utils/errorHandler'

const cash: PaymentMethodRef = {
  id: 'cash',
  code: 'CASH',
  name: 'Efectivo (Caja)',
  description: 'Caja',
  requiresReference: false,
  allowsChange: true,
}

const card: PaymentMethodRef = {
  id: 'card',
  code: 'CARD',
  name: 'Tarjeta Visa',
  description: 'POS',
  requiresReference: true,
  allowsChange: false,
}

const account: Account = {
  id: 'acc-1',
  sessionId: 'ses-1',
  tableId: '5',
  name: 'Cuenta General',
  dinerCount: 1,
  assignedDinerIds: [],
  status: 'OPEN',
  subtotal: 30.51,
  taxAmount: 5.49,
  serviceCharge: 0,
  total: 36,
  paidAmount: 0,
  pendingBalance: 36,
  isGeneral: true,
}

function renderPanel(onSubmit = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return {
    onSubmit,
    user: userEvent.setup(),
    ...render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <PaymentPanel
            account={account}
            tableCode="M-05"
            methods={[cash, card]}
            existing={[]}
            orders={[]}
            allocations={[]}
            currency="PEN"
            currencySymbol="S/"
            onSubmit={onSubmit}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  }
}

describe('PaymentPanel', () => {
  it('opens a review modal without charging, then confirms the payload', async () => {
    const { user, onSubmit } = renderPanel()
    await user.click(screen.getByRole('button', { name: /Revisar pago/ }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: /Confirmar pago/ })).toBeInTheDocument()
    expect(screen.getByText(/M-05 · Cuenta General/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Confirmar pago/ }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    const [lines, key] = onSubmit.mock.calls[0]!
    expect(lines[0].amount).toBe(36)
    expect(typeof key).toBe('string')
  })

  it('shows the backend rejection instead of a generic pending-charge message', async () => {
    const { user, onSubmit } = renderPanel(
      vi.fn().mockRejectedValue(new AppOperationError('Debe abrir caja para poder registrar ventas.')),
    )
    await user.click(screen.getByRole('button', { name: /Revisar pago/ }))
    await user.click(screen.getByRole('button', { name: /Confirmar pago/ }))
    expect(await screen.findByText('Debe abrir caja para poder registrar ventas.')).toBeInTheDocument()
    expect(screen.queryByText(/Hay un cobro pendiente de confirmar/)).not.toBeInTheDocument()
  })

  it('labels a partial charge as an abono and keeps the review as a modal', async () => {
    const { user } = renderPanel()
    const amount = screen.getByLabelText(/Monto a aplicar/)
    await user.clear(amount)
    await user.type(amount, '20')
    await user.click(screen.getByRole('button', { name: /Revisar abono/ }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Confirmar abono/ })).toBeInTheDocument()
    expect(screen.getByText(/Saldo restante/)).toBeInTheDocument()
  })
})
