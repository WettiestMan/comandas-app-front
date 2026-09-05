import { Navigate } from 'react-router-dom'
import { Spinner } from '@/design-system/atoms/Spinner'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { getDefaultRouteByRole } from '@/utils/getDefaultRouteByRole'
import { useAuthStore } from '@/store/auth.store'

/** Resolves `/` to the login screen or the user's role-appropriate landing route. */
export function RootRedirect() {
  const { isAuthenticated, isBootstrapping, roles } = useAuth()
  const defaultRoute = useAuthStore((state) => state.defaultRoute)

  if (isBootstrapping) {
    return (
      <div className="route-fallback">
        <Spinner size="lg" label="Cargando" />
        <span>Cargando…</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace />
  }

  return <Navigate to={getDefaultRouteByRole(roles, defaultRoute)} replace />
}
