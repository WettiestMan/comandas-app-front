import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PERMISSIONS } from '@/constants/permissions'
import { KitchenPage } from '@/modules/kitchen/pages/KitchenPage'
import { resetKitchenMocks } from '@/modules/kitchen/services/kitchen.mocks'
import { useAuthStore } from '@/store/auth.store'

vi.mock('@/modules/kitchen/services/kitchen.service', async () => {
  const { kitchenMockRepository } = await import('@/modules/kitchen/services/kitchen.mocks')
  return { kitchenService: kitchenMockRepository }
})

vi.mock('@/modules/settings/services/settings.service', async () => {
  const { settingsMockRepository } = await import('@/modules/settings/services/settings.mocks')
  return { settingsService: settingsMockRepository }
})

function renderKitchen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <KitchenPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('KitchenPage', () => {
  beforeEach(() => {
    resetKitchenMocks()
    useAuthStore.setState({
      permissions: [PERMISSIONS.KDS_VER, PERMISSIONS.KDS_GESTIONAR],
      roles: [{ id: 1, code: 'ADMIN', name: 'Administrador' }],
      user: { id: 1, name: 'Admin', email: 'admin@restaurante.com' },
      isAuthenticated: true,
    } as never)
  })

  it('renders the KDS board and starts a pending item', async () => {
    const user = userEvent.setup()
    renderKitchen()

    expect(await screen.findByRole('heading', { name: 'Cocina / KDS' })).toBeInTheDocument()
    expect(await screen.findByText(/Ceviche Mixto/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cocina Fría' }))
    expect(await screen.findByText(/Ceviche Mixto/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Iniciar preparación' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Marcar listo' })).toBeInTheDocument()
    })
  }, 15_000)
})
