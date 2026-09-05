import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthGuard } from '@/app/guards/AuthGuard'
import { useAuthStore } from '@/store/auth.store'

function renderWithGuard(initialEntry: string) {
  const router = createMemoryRouter(
    [
      {
        element: <AuthGuard />,
        children: [{ path: '/dashboard', element: <div>Dashboard Content</div> }],
      },
      { path: '/login', element: <div>Login Page</div> },
    ],
    { initialEntries: [initialEntry] },
  )

  return render(<RouterProvider router={router} />)
}

describe('AuthGuard', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
  })

  it('redirects unauthenticated users to /login', () => {
    renderWithGuard('/dashboard')

    expect(screen.getByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('Dashboard Content')).not.toBeInTheDocument()
  })

  it('renders protected content for authenticated users', () => {
    useAuthStore.getState().setSession({
      user: { id: 1, name: 'Admin', email: 'admin@resto.com' },
      roles: [{ id: 1, code: 'ADMIN', name: 'Administrador' }],
      permissions: ['dashboard.view'],
      restaurant: null,
      branch: null,
      defaultRoute: null,
    })

    renderWithGuard('/dashboard')

    expect(screen.getByText('Dashboard Content')).toBeInTheDocument()
  })
})
