import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { queryKeys } from '@/constants/queryKeys'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { AuthTemplate } from '@/design-system'
import { AuthBranding } from '@/modules/auth/components/AuthBranding'
import { LoginForm } from '@/modules/auth/components/LoginForm'
import { authService } from '@/modules/auth/services/auth.service'
import { sessionStorageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'
import { useAuth } from '@/hooks/useAuth'
import { getDefaultRouteByRole } from '@/utils/getDefaultRouteByRole'

interface LocationState {
  from?: { pathname: string }
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const setSession = useAuthStore((state) => state.setSession)
  const hasToken = Boolean(sessionStorageService.getItem(STORAGE_KEYS.accessToken))
  const { data } = useQuery({
    queryKey: queryKeys.auth.refreshOnLogin,
    queryFn: authService.refreshToken,
    enabled: !hasToken && !isAuthenticated,
    retry: false,
  })

  useEffect(() => {
    if (!data || isAuthenticated) {
      return
    }

    setSession(data.session, data.token)
    const state = location.state as LocationState | null
    const target = state?.from?.pathname ?? getDefaultRouteByRole(data.session.roles, data.session.defaultRoute)
    void navigate(target, { replace: true })
  }, [data, isAuthenticated, location.state, navigate, setSession])

  return (
    <AuthTemplate>
      <AuthBranding />
      <LoginForm />
    </AuthTemplate>
  )
}
