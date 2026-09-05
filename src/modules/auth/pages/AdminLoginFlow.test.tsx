import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { AuthGuard } from '@/app/guards/AuthGuard'
import { PermissionGuard } from '@/app/guards/PermissionGuard'
import { PERMISSIONS } from '@/constants/permissions'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { LoginPage } from '@/modules/auth/pages/LoginPage'
import { DashboardPage } from '@/modules/dashboard/pages/DashboardPage'
import { useAuthStore } from '@/store/auth.store'

/**
 * Simulates a full ADMIN login end-to-end without a real backend: it mocks
 * `authService.login` to resolve exactly what Laravel is contracted to
 * return (see docs/backend-auth-contract.md) and drives the real UI
 * (LoginForm -> auth.store -> guards -> DashboardLayout) from there.
 */
vi.mock('@/modules/auth/services/auth.service', () => ({
  authService: {
    login: vi.fn(async (credentials: { email: string; password: string }) => ({
      token: 'fake-admin-token',
      session: {
        user: { id: 1, name: 'Alejandro Sanz', email: credentials.email },
        roles: [{ id: 1, code: 'ADMIN' as const, name: 'Administrador' }],
        permissions: Object.values(PERMISSIONS),
        restaurant: { id: 1, name: 'Mi Restaurante' },
        branch: { id: 1, name: 'Sucursal Principal' },
        defaultRoute: '/dashboard',
      },
    })),
    logout: vi.fn(async () => undefined),
    me: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}))

function renderApp() {
  const testRouter = createMemoryRouter(
    [
      {
        element: <AuthLayout />,
        children: [{ path: '/login', element: <LoginPage /> }],
      },
      {
        element: <AuthGuard />,
        children: [
          {
            element: <DashboardLayout />,
            children: [
              {
                element: <PermissionGuard permission={PERMISSIONS.DASHBOARD_VIEW} />,
                children: [{ path: '/dashboard', element: <DashboardPage /> }],
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: ['/login'] },
  )

  return render(
    <AppProviders>
      <RouterProvider router={testRouter} />
    </AppProviders>,
  )
}

describe('Admin login flow (simulated, no backend)', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
  })

  it('logs an administrator in and lands on the permission-filtered dashboard', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.type(screen.getByLabelText('Correo Electrónico'), 'administrador@resto.com')
    await user.type(screen.getByLabelText('Contraseña'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    // Navbar greets the logged-in admin by first name once redirected to /dashboard.
    expect(await screen.findByText('¡Hola, Alejandro!')).toBeInTheDocument()

    // Session was persisted in the store (and token in localStorage) as an ADMIN.
    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(true)
    expect(state.hasRole('ADMIN')).toBe(true)
    expect(state.hasPermission('users.manage')).toBe(true)
    expect(localStorage.getItem(STORAGE_KEYS.accessToken)).toBe('fake-admin-token')

    // Sidebar renders every module because the ADMIN mock has all permissions.
    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    for (const label of ['Dashboard', 'Mesas', 'Pedidos', 'Caja', 'Usuarios', 'Configuración']) {
      expect(within(nav).getByText(label)).toBeInTheDocument()
    }

    // Dashboard quick-access grid is also fully visible for the admin.
    await waitFor(() => {
      expect(screen.getByText('12 Módulos Disponibles')).toBeInTheDocument()
    })
  })
})
