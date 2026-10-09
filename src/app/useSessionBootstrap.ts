import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authService } from '@/modules/auth/services/auth.service'
import { sessionStorageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'

/**
 * Restores the session before protected routes decide whether to redirect.
 * Tabs without an access token can still recover a session through the refresh cookie.
 */
export function useSessionBootstrap(): void {
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const finishBootstrap = useAuthStore((state) => state.finishBootstrap)
  const hasToken = Boolean(sessionStorageService.getItem(STORAGE_KEYS.accessToken))

  const { data, error, isFetched } = useQuery({
    queryKey: queryKeys.auth.bootstrap,
    queryFn: async () => {
      if (hasToken) {
        return { session: await authService.me(), token: undefined }
      }

      return authService.refreshToken()
    },
    enabled: isBootstrapping,
    retry: false,
  })

  useEffect(() => {
    if (!isBootstrapping) {
      return
    }

    if (!isFetched) {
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
