import { ROLES, type RoleCode } from '@/constants/roles'
import { ROUTES } from '@/constants/routes'
import type { Role } from '@/types/auth.types'

/**
 * Fallback mapping used only when the backend doesn't send `default_route`.
 * Keep this centralized instead of scattering role checks across components.
 */
const ROLE_DEFAULT_ROUTE: Record<RoleCode, string> = {
  [ROLES.ADMIN]: ROUTES.dashboard,
  [ROLES.SUPERVISOR]: ROUTES.dashboard,
  [ROLES.WAITER]: ROUTES.tables,
  [ROLES.KITCHEN_HOT]: ROUTES.kitchen,
  [ROLES.KITCHEN_COLD]: ROUTES.kitchen,
  [ROLES.BAR]: ROUTES.kitchen,
  [ROLES.CASHIER]: ROUTES.cashRegister,
  [ROLES.WAREHOUSE]: ROUTES.inventory,
}

/** Priority order used when a user holds more than one role. */
const ROLE_PRIORITY: RoleCode[] = [
  ROLES.ADMIN,
  ROLES.SUPERVISOR,
  ROLES.CASHIER,
  ROLES.WAITER,
  ROLES.WAREHOUSE,
  ROLES.KITCHEN_HOT,
  ROLES.KITCHEN_COLD,
  ROLES.BAR,
]

/**
 * Resolves the landing route right after login (or session restore).
 * Prefers the backend-provided `default_route` — only falls back to the
 * frontend's role → route table when the backend doesn't send one.
 */
export function getDefaultRouteByRole(roles: Role[], backendDefaultRoute?: string | null): string {
  if (backendDefaultRoute) {
    return backendDefaultRoute
  }

  const codes = new Set(roles.map((role) => role.code))

  for (const code of ROLE_PRIORITY) {
    if (codes.has(code)) {
      return ROLE_DEFAULT_ROUTE[code]
    }
  }

  return ROUTES.dashboard
}
