import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '@/design-system/atoms/Spinner'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

/**
 * Frontend-only navigation guard.
 * Real authorization must always be enforced by the backend.
 * This guard exists for UX and route control, not security.
 */
export function AuthGuard() {
  const { isAuthenticated, isBootstrapping } = useAuth()
  const location = useLocation()

  // Wait for GET /auth/me to resolve before deciding — otherwise a page
  // refresh would always bounce an already-authenticated user to /login.
  if (isBootstrapping) {
    return (
      <div className="route-fallback">
        <Spinner size="lg" label="Verificando sesión" />
        <span>Verificando sesión…</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />
  }

  return <Outlet />
}
