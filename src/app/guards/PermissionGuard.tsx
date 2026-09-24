import { Navigate, Outlet } from 'react-router-dom'
import type { Permission } from '@/constants/permissions'
import { ROUTES } from '@/constants/routes'
import { usePermissions } from '@/hooks/usePermissions'

interface PermissionGuardProps {
  /** User must hold this single permission. */
  permission?: Permission
  /** User must hold at least one of these permissions. */
  anyOf?: Permission[]
  redirectTo?: string
}

/**
 * Route-level permission gate. Renders its child routes (`<Outlet />`) only
 * if the current user holds the required permission(s); otherwise redirects
 * to the Forbidden page. This is a UX guard only — Laravel must validate
 * every privileged endpoint independently.
 */
export function PermissionGuard({ permission, anyOf, redirectTo = ROUTES.forbidden }: PermissionGuardProps) {
  const { hasPermission, hasAnyPermission } = usePermissions()

  const allowed = permission
    ? hasPermission(permission)
    : anyOf
      ? hasAnyPermission(anyOf)
      : true

  if (!allowed) {
    return <Navigate to={redirectTo} replace />
  }

  return <Outlet />
}
