import { create } from 'zustand'
import type { Permission } from '@/constants/permissions'
import type { RoleCode } from '@/constants/roles'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { localStorageService, sessionStorageService } from '@/services/storage/storage.service'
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
    * True while the app restores a session from an access token or refresh
    * cookie on first load. Guards wait before redirecting to /login.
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
 * The access token is kept in sessionStorage so it is cleared when the browser
 * tab session ends. The refresh cookie is managed by Laravel; auth-service
 * requests opt into cookies with `withCredentials`.
 */
localStorageService.removeItem(STORAGE_KEYS.accessToken)

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  roles: [],
  permissions: [],
  restaurant: null,
  branch: null,
  defaultRoute: null,
  isAuthenticated: false,
  isBootstrapping: true,

  setSession: (session, token) => {
    if (token) {
      localStorageService.removeItem(STORAGE_KEYS.accessToken)
      sessionStorageService.setItem(STORAGE_KEYS.accessToken, token)
    }

    set({
      user: session.user,
      roles: session.roles,
      permissions: session.permissions,
      restaurant: session.restaurant,
      branch: session.branch,
      defaultRoute: session.defaultRoute,
      isAuthenticated: true,
      isBootstrapping: false,
    })
  },

  clearSession: () => {
    localStorageService.removeItem(STORAGE_KEYS.accessToken)
    sessionStorageService.removeItem(STORAGE_KEYS.accessToken)
    localStorageService.removeItem(STORAGE_KEYS.refreshToken)
    localStorageService.removeItem(STORAGE_KEYS.user)

    set({
      user: null,
      roles: [],
      permissions: [],
      restaurant: null,
      branch: null,
      defaultRoute: null,
      isAuthenticated: false,
      isBootstrapping: false,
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
