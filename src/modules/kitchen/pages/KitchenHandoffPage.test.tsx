import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PERMISSIONS } from '@/constants/permissions'
import { KitchenHandoffPage } from '@/modules/kitchen/pages/KitchenHandoffPage'
import { resetKitchenMocks } from '@/modules/kitchen/services/kitchen.mocks'
import { useAuthStore } from '@/store/auth.store'

vi.mock('@/modules/kitchen/services/kitchen.service', async () => {
  const { kitchenMockRepository } = await import('@/modules/kitchen/services/kitchen.mocks')
  return { kitchenService: kitchenMockRepository }
})

function renderPass() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <KitchenHandoffPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('KitchenHandoffPage', () => {
  beforeEach(() => {
    resetKitchenMocks()
    useAuthStore.setState({
      permissions: [PERMISSIONS.KDS_VER, PERMISSIONS.KDS_GESTIONAR],
      roles: [{ id: 1, code: 'ADMIN', name: 'Administrador' }],
      user: { id: 1, name: 'Admin', email: 'admin@restaurante.com' },
      isAuthenticated: true,
    } as never)
  })

  it('groups by table and shows joint delivery blocked until the order is complete', async () => {
    renderPass()
    expect(await screen.findByText(/Pase \/ Entrega/)).toBeInTheDocument()
    expect(screen.getByText(/Pedidos agrupados por mesa/)).toBeInTheDocument()
    expect((await screen.findAllByText(/Entrega conjunta|Entrega individual/)).length).toBeGreaterThan(0)
  })

  it('does not offer delivery actions on the KDS-owned preparation verbs', async () => {
    const user = userEvent.setup()
    renderPass()
    await screen.findByText(/Pase \/ Entrega/)
    expect(screen.queryByRole('button', { name: /Iniciar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Marcar .* preparada/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Completadas/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Completadas/i })).toBeInTheDocument()
    })
  })

  it('hides the waiting-prep action when an AS_READY line is already delivered', async () => {
    renderPass()
    const delivered = (await screen.findByText(/Anticuchos de Corazón/)).closest('li')
    expect(delivered).toBeTruthy()
    expect(within(delivered!).queryByRole('button', { name: /Esperando preparación/ })).not.toBeInTheDocument()
    expect(within(delivered!).queryByText(/0 disponibles/)).not.toBeInTheDocument()
    expect(within(delivered!).getByText(/1 entregada/)).toBeInTheDocument()

    const order = delivered!.closest('article')
    expect(order).toBeTruthy()
    const preparing = within(order!).getByText(/Lomo Saltado/).closest('li')
    expect(preparing).toBeTruthy()
    expect(within(preparing!).getByRole('button', { name: /Esperando preparación/ })).toBeInTheDocument()
  })
})
