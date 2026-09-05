import type { ReactNode } from 'react'
import type { Permission } from '@/constants/permissions'
import { usePermissions } from '@/hooks/usePermissions'

export interface CanProps {
  /** User must hold this single permission. */
  permission?: Permission
  /** User must hold at least one of these permissions. */
  anyOf?: Permission[]
  /** User must hold every one of these permissions. */
  allOf?: Permission[]
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Declarative permission gate for inline UI (buttons, menu items, sections).
 * For route-level protection use `AuthGuard` / `PermissionGuard` instead.
 *
 * This is a UX convenience only — Laravel must independently authorize every
 * request regardless of what this component decides to render.
 */
export function Can({ permission, anyOf, allOf, fallback = null, children }: CanProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions()

  let allowed = true

  if (permission) {
    allowed = hasPermission(permission)
  } else if (anyOf) {
    allowed = hasAnyPermission(anyOf)
  } else if (allOf) {
    allowed = hasAllPermissions(allOf)
  }

  return allowed ? <>{children}</> : <>{fallback}</>
}
