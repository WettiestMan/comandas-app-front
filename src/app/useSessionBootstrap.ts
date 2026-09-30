import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authService } from '@/modules/auth/services/auth.service'
import { sessionStorageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'

/**
 * Runs once on app start: validates an existing access token with GET /auth/me.
 * Cookie refresh is handled separately by the login page so other public pages
 * remain available without waiting for authentication.
 */
export function useSessionBootstrap(): void {
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const finishBootstrap = useAuthStore((state) => state.finishBootstrap)
  const hasToken = Boolean(sessionStorageService.getItem(STORAGE_KEYS.accessToken))

  const { data, error, isFetched } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authService.me,
    enabled: hasToken && isBootstrapping,
    retry: false,
  })

  useEffect(() => {
    if (!isBootstrapping) {
      return
    }

    if (!hasToken) {
      finishBootstrap()
      return
    }

    if (!isFetched) {
      return
    }

    if (data) {
      setSession(data)
    } else if (error) {
      clearSession()
    }

    finishBootstrap()
  }, [isBootstrapping, hasToken, isFetched, data, error, setSession, clearSession, finishBootstrap])
}
