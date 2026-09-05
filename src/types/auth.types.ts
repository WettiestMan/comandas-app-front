import type { Permission } from '@/constants/permissions'
import type { RoleCode } from '@/constants/roles'

/** Minimal user identity. Never includes password or other sensitive fields. */
export interface AuthUser {
  id: number
  name: string
  email: string
}

export interface Role {
  id: number
  code: RoleCode
  name: string
}

export interface Restaurant {
  id: number
  name: string
}

export interface Branch {
  id: number
  name: string
}

/**
 * Normalized session shape used across the app (store, guards, navigation).
 * Mapped from Laravel's snake_case payload by `modules/auth/services/auth.service.ts`.
 */
export interface AuthSession {
  user: AuthUser
  roles: Role[]
  permissions: Permission[]
  restaurant: Restaurant | null
  branch: Branch | null
  /** Backend-provided landing route (e.g. "/dashboard"), preferred over frontend role heuristics. */
  defaultRoute: string | null
}

export interface LoginCredentials {
  email: string
  password: string
  remember?: boolean
}
