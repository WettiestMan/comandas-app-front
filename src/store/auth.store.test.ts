import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { useAuthStore } from '@/store/auth.store'

const session = {
  user: { id: 1, name: 'Admin', email: 'admin@resto.com' },
  roles: [{ id: 1, code: 'ADMIN' as const, name: 'Administrador' }],
  permissions: ['mesas.ver' as const, 'reportes.ver' as const],
  restaurant: null,
  branch: null,
  defaultRoute: '/dashboard',
}

describe('auth.store', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
  })

  it('hasPermission reflects the active session', () => {
    expect(useAuthStore.getState().hasPermission('mesas.ver')).toBe(false)

    useAuthStore.getState().setSession(session)

    expect(useAuthStore.getState().hasPermission('mesas.ver')).toBe(true)
    expect(useAuthStore.getState().hasPermission('inventario.ver')).toBe(false)
  })

  it('hasRole reflects the active session', () => {
    useAuthStore.getState().setSession(session)

    expect(useAuthStore.getState().hasRole('ADMIN')).toBe(true)
    expect(useAuthStore.getState().hasRole('MESERO')).toBe(false)
  })

  it('stores the access token in sessionStorage and removes a legacy local token', () => {
    localStorage.setItem(STORAGE_KEYS.accessToken, 'legacy-token')

    useAuthStore.getState().setSession(session, 'session-token')

    expect(sessionStorage.getItem(STORAGE_KEYS.accessToken)).toBe('session-token')
    expect(localStorage.getItem(STORAGE_KEYS.accessToken)).toBeNull()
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
