import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authService } from '@/modules/auth/services/auth.service'
import { sessionStorageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'

/**
 * Runs once on app start: validates an existing access token with GET /auth/me,
 * or uses the refresh cookie to obtain a new token when none is present.
 * `AuthGuard` shows a spinner while `isBootstrapping`.
 */
export function useSessionBootstrap(): void {
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const finishBootstrap = useAuthStore((state) => state.finishBootstrap)
  const hasToken = Boolean(sessionStorageService.getItem(STORAGE_KEYS.accessToken))

  const { data, error, isFetched } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      if (hasToken) {
        return { session: await authService.me(), token: undefined }
      }

      const { session, token } = await authService.refreshToken()
      return { session, token }
    },
    enabled: isBootstrapping,
    retry: false,
  })

  useEffect(() => {
    if (!isBootstrapping || !isFetched) {
      return
    }

    if (data) {
      setSession(data.session, data.token)
    } else if (error) {
      clearSession()
    }

    finishBootstrap()
  }, [isBootstrapping, isFetched, data, error, setSession, clearSession, finishBootstrap])
}
