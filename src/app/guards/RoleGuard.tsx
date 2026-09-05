import { Navigate, Outlet } from 'react-router-dom'
import type { RoleCode } from '@/constants/roles'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

interface RoleGuardProps {
  role?: RoleCode
  anyOf?: RoleCode[]
  redirectTo?: string
}

/**
 * Route-level role gate. Prefer `PermissionGuard` for most cases — roles are
 * just permission bundles and permissions are more granular/composable. Use
 * this only when a check truly depends on the role itself.
 */
export function RoleGuard({ role, anyOf, redirectTo = ROUTES.forbidden }: RoleGuardProps) {
  const { hasRole, hasAnyRole } = useAuth()

  const allowed = role ? hasRole(role) : anyOf ? hasAnyRole(anyOf) : true

  if (!allowed) {
    return <Navigate to={redirectTo} replace />
  }

  return <Outlet />
}
