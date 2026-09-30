import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { queryClient } from '@/app/queryClient'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authService } from '@/modules/auth/services/auth.service'
import { LoginPage } from '@/modules/auth/pages/LoginPage'
import { useAuthStore } from '@/store/auth.store'

vi.mock('@/modules/auth/services/auth.service', () => ({
  authService: {
    login: vi.fn(),
    refreshToken: vi.fn(),
  },
}))

const session = {
  user: { id: 1, name: 'Admin', email: 'admin@resto.com' },
  roles: [{ id: 1, code: 'ADMIN' as const, name: 'Administrador' }],
  permissions: ['mesas.ver' as const],
  restaurant: null,
  branch: null,
  defaultRoute: '/dashboard',
}

describe('LoginPage', () => {
  beforeEach(() => {
    queryClient.clear()
    useAuthStore.getState().clearSession()
    vi.mocked(authService.refreshToken).mockRejectedValue(new Error('No refresh cookie'))
  })

  it('validates required fields with Zod', async () => {
    const user = userEvent.setup()

    render(
      <AppProviders>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AppProviders>,
    )

    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    expect(await screen.findByText('Ingresa un correo válido')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
  })

  it('rejects malformed emails without submitting', async () => {
    const user = userEvent.setup()

    render(
      <AppProviders>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AppProviders>,
    )

    await user.type(screen.getByLabelText('Correo Electrónico'), 'not-an-email')
    await user.type(screen.getByLabelText('Contraseña'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    expect(await screen.findByText('Ingresa un correo válido')).toBeInTheDocument()
  })

  it('refreshes a remembered session in the background and forwards to the dashboard', async () => {
    vi.mocked(authService.refreshToken).mockResolvedValue({ session, token: 'refreshed-token' })

    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<div>Dashboard after refresh</div>} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    )

    expect(await screen.findByText('Dashboard after refresh')).toBeInTheDocument()
    expect(authService.refreshToken).toHaveBeenCalledOnce()
    expect(sessionStorage.getItem(STORAGE_KEYS.accessToken)).toBe('refreshed-token')
  })
})
