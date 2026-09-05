import { useAuthStore } from '@/store/auth.store'

/**
 * Read-only session accessor. For login/logout side effects, see
 * `modules/auth/services/auth.service.ts` and `modules/auth/hooks/useLogout.ts`.
 */
export function useAuth() {
  const user = useAuthStore((state) => state.user)
  const roles = useAuthStore((state) => state.roles)
  const restaurant = useAuthStore((state) => state.restaurant)
  const branch = useAuthStore((state) => state.branch)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const hasRole = useAuthStore((state) => state.hasRole)
  const hasAnyRole = useAuthStore((state) => state.hasAnyRole)

  return {
    user,
    roles,
    restaurant,
    branch,
    isAuthenticated,
    isBootstrapping,
    hasRole,
    hasAnyRole,
  }
}
