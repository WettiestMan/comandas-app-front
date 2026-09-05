import type { Permission } from '@/constants/permissions'
import { useAuthStore } from '@/store/auth.store'

export function usePermissions() {
  const permissions = useAuthStore((state) => state.permissions)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const hasAllPermissions = useAuthStore((state) => state.hasAllPermissions)

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  }
}

export type { Permission }
