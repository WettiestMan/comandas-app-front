import { create } from 'zustand'
import type { Permission } from '@/constants/permissions'
import type { RoleCode } from '@/constants/roles'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { storageService } from '@/services/storage/storage.service'
import type { AuthSession, AuthUser, Branch, Restaurant, Role } from '@/types/auth.types'

interface AuthState {
  user: AuthUser | null
  roles: Role[]
  permissions: Permission[]
  restaurant: Restaurant | null
  branch: Branch | null
  defaultRoute: string | null
  isAuthenticated: boolean
  /**
   * True while the app is verifying an existing token against GET /auth/me
   * on first load. Guards must wait for this before redirecting to /login,
   * otherwise a hard refresh would always bounce an authenticated user.
   */
  isBootstrapping: boolean
  setSession: (session: AuthSession, token?: string) => void
  clearSession: () => void
  finishBootstrap: () => void
  hasRole: (role: RoleCode) => boolean
  hasAnyRole: (roles: RoleCode[]) => boolean
  hasPermission: (permission: Permission) => boolean
  hasAnyPermission: (permissions: Permission[]) => boolean
  hasAllPermissions: (permissions: Permission[]) => boolean
}

/**
 * Token storage decision (Phase 2): the access token is kept in localStorage
 * under STORAGE_KEYS.accessToken so it survives full page reloads and is easy
 * to attach to Axios requests via the request interceptor. It is NOT the most
 * secure option (vulnerable to XSS) but keeps the frontend backend-agnostic
 * for now. If Laravel later issues an HttpOnly cookie session instead, only
 * `interceptors.ts` (drop the Authorization header, add `withCredentials`)
 * and this store (drop the token read/write) need to change — no other
 * module references localStorage directly.
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  roles: [],
  permissions: [],
  restaurant: null,
  branch: null,
  defaultRoute: null,
  isAuthenticated: false,
  isBootstrapping: Boolean(storageService.getItem(STORAGE_KEYS.accessToken)),

  setSession: (session, token) => {
    if (token) {
      storageService.setItem(STORAGE_KEYS.accessToken, token)
    }

    set({
      user: session.user,
      roles: session.roles,
      permissions: session.permissions,
      restaurant: session.restaurant,
      branch: session.branch,
      defaultRoute: session.defaultRoute,
      isAuthenticated: true,
    })
  },

  clearSession: () => {
    storageService.removeItem(STORAGE_KEYS.accessToken)
    storageService.removeItem(STORAGE_KEYS.refreshToken)
    storageService.removeItem(STORAGE_KEYS.user)

    set({
      user: null,
      roles: [],
      permissions: [],
      restaurant: null,
      branch: null,
      defaultRoute: null,
      isAuthenticated: false,
    })
  },

  finishBootstrap: () => set({ isBootstrapping: false }),

  hasRole: (role) => get().roles.some((current) => current.code === role),

  hasAnyRole: (roles) => {
    const owned = new Set(get().roles.map((role) => role.code))
    return roles.some((role) => owned.has(role))
  },

  hasPermission: (permission) => get().permissions.includes(permission),

  hasAnyPermission: (permissions) => {
    const owned = get().permissions
    return permissions.some((permission) => owned.includes(permission))
  },

  hasAllPermissions: (permissions) => {
    const owned = get().permissions
    return permissions.every((permission) => owned.includes(permission))
  },
}))
