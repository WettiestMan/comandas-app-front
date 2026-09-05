import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/store/auth.store'

const session = {
  user: { id: 1, name: 'Admin', email: 'admin@resto.com' },
  roles: [{ id: 1, code: 'ADMIN' as const, name: 'Administrador' }],
  permissions: ['dashboard.view' as const, 'users.manage' as const],
  restaurant: null,
  branch: null,
  defaultRoute: '/dashboard',
}

describe('auth.store', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
  })

  it('hasPermission reflects the active session', () => {
    expect(useAuthStore.getState().hasPermission('dashboard.view')).toBe(false)

    useAuthStore.getState().setSession(session)

    expect(useAuthStore.getState().hasPermission('dashboard.view')).toBe(true)
    expect(useAuthStore.getState().hasPermission('reports.view')).toBe(false)
  })

  it('hasRole reflects the active session', () => {
    useAuthStore.getState().setSession(session)

    expect(useAuthStore.getState().hasRole('ADMIN')).toBe(true)
    expect(useAuthStore.getState().hasRole('WAITER')).toBe(false)
  })

  it('clearSession wipes user, roles and permissions', () => {
    useAuthStore.getState().setSession(session)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)

    useAuthStore.getState().clearSession()

    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(false)
    expect(state.user).toBeNull()
    expect(state.roles).toEqual([])
    expect(state.permissions).toEqual([])
  })
})
