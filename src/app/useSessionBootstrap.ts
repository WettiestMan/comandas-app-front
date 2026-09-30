import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authService } from '@/modules/auth/services/auth.service'
import { storageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'

/**
 * Runs once on app start: if a token was persisted from a previous session,
 * validates it against GET /auth/me and hydrates the store; otherwise leaves
 * the user logged out. `AuthGuard` shows a spinner while `isBootstrapping`.
 */
export function useSessionBootstrap(): void {
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const finishBootstrap = useAuthStore((state) => state.finishBootstrap)
  const hasToken = Boolean(storageService.getItem(STORAGE_KEYS.accessToken))

  const { data, error, isFetched } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authService.me,
    enabled: hasToken && isBootstrapping,
    retry: false,
  })

  useEffect(() => {
    if (!isBootstrapping || !isFetched) {
      return
    }

    if (data) {
      setSession(data)
    } else if (error) {
      clearSession()
    }

    finishBootstrap()
  }, [isBootstrapping, isFetched, data, error, setSession, clearSession, finishBootstrap])
}
