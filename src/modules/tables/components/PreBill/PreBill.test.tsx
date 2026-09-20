import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PreBillModal } from '@/modules/tables/components/PreBill/PreBill'
import { mapPreBill } from '@/modules/tables/services/tables.mapper'

vi.mock('@/modules/settings/services/settings.service', () => ({
  settingsService: {
    getRestaurant: vi.fn().mockResolvedValue({
      id: 'restaurant-1',
      commercialName: 'Restaurante Sabores del Perú',
      legalName: 'Sabores del Perú Gastronomía S.A.C.',
      taxId: '20601234567',
      phone: '',
      email: '',
      address: 'Av. Larco 789, Miraflores, Lima',
      currency: 'PEN',
      currencySymbol: 'S/',
      timezone: 'America/Lima',
      serviceChargePercent: 0,
      applyServiceChargeToAllAccounts: false,
    }),
  },
}))

function renderTicket() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  })
  const bill = mapPreBill({
    account_id: 'acc-1',
    account_name: 'Cuenta General',
    table_code: 'M-05',
    diner_count: 1,
    items: [
      {
        order_item_id: 'itm-1',
        name: 'Ají de Gallina Norteño',
        quantity: 1,
        unit_price: 36,
        line_total: 36,
        modifiers: [],
      },
    ],
    subtotal: 30.51,
    tax_percent: 18,
    tax_amount: 5.49,
    include_tax_in_prices: true,
    service_charge_percent: 0,
    service_charge: 0,
    total: 36,
    paid_amount: 0,
    pending_balance: 36,
    generated_at: '2026-09-20T09:57:00-05:00',
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PreBillModal bill={bill} tableId="5" onClose={() => undefined} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('PreBillModal', () => {
  it('maps Laravel snake_case amounts and never shows NaN', async () => {
    renderTicket()

    expect(screen.getByText(/Pre-cuenta \/ Ticket de Consumo/)).toBeInTheDocument()
    expect(screen.getByText(/1x Ají de Gallina Norteño/)).toBeInTheDocument()
    expect(screen.getAllByText(/S\/\s*36\.00/).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('TOTAL A PAGAR:')).toBeInTheDocument()
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument()
    expect(await screen.findByText('Restaurante Sabores del Perú')).toBeInTheDocument()
    expect(screen.getByText(/RUC: 20601234567/)).toBeInTheDocument()
  })
})
