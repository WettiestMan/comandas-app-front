import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Spinner } from '@/design-system/atoms/Spinner'
import { AuthTemplate } from '@/design-system'
import { AuthBranding } from '@/modules/auth/components/AuthBranding'
import { LoginForm } from '@/modules/auth/components/LoginForm'
import { useAuthStore } from '@/store/auth.store'
import { useAuth } from '@/hooks/useAuth'
import { getDefaultRouteByRole } from '@/utils/getDefaultRouteByRole'

interface LocationState {
  from?: { pathname: string }
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, isBootstrapping, roles } = useAuth()
  const defaultRoute = useAuthStore((state) => state.defaultRoute)

  useEffect(() => {
    if (isBootstrapping || !isAuthenticated) {
      return
    }

    const state = location.state as LocationState | null
    const target = state?.from?.pathname ?? getDefaultRouteByRole(roles, defaultRoute)
    void navigate(target, { replace: true })
  }, [isBootstrapping, isAuthenticated, roles, defaultRoute, location.state, navigate])

  if (isBootstrapping) {
    return (
      <div className="route-fallback">
        <Spinner size="lg" label="Verificando sesión" />
        <span>Verificando sesión…</span>
      </div>
    )
  }

  return (
    <AuthTemplate>
      <AuthBranding />
      <LoginForm />
    </AuthTemplate>
  )
}
