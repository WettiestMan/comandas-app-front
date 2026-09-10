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
  [ROLES.MESERO]: ROUTES.tables,
  [ROLES.CAJERO]: ROUTES.cash,
  [ROLES.COCINA_CALIENTE]: ROUTES.kitchen,
  [ROLES.COCINA_FRIA]: ROUTES.kitchen,
  [ROLES.BARRA]: ROUTES.kitchen,
  [ROLES.ALMACEN]: ROUTES.inventory,
}

/** Priority order used when a user holds more than one role. */
const ROLE_PRIORITY: RoleCode[] = [
  ROLES.ADMIN,
  ROLES.SUPERVISOR,
  ROLES.CAJERO,
  ROLES.MESERO,
  ROLES.ALMACEN,
  ROLES.COCINA_CALIENTE,
  ROLES.COCINA_FRIA,
  ROLES.BARRA,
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
