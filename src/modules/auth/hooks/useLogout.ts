import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { queryClient } from '@/app/queryClient'
import { ROUTES } from '@/constants/routes'
import { authService } from '@/modules/auth/services/auth.service'
import { websocketClient } from '@/services/websocket/websocketClient'
import { useAuthStore } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { useRestaurantStore } from '@/store/restaurant.store'

const LOGOUT_CHANNEL = 'logout'

function clearLocalSession(): void {
  authService.invalidatePendingRefresh()
  useAuthStore.getState().clearSession()
  useRestaurantStore.getState().clearRestaurantContext()
  useNotificationStore.getState().clear()
  queryClient.clear()
  websocketClient.disconnect()
}

function broadcastLogout(): void {
  if (typeof BroadcastChannel === 'undefined') {
    return
  }

  const channel = new BroadcastChannel(LOGOUT_CHANNEL)
  channel.postMessage('logout')
  channel.close()
}

/**
 * Centralized logout flow: calls the backend (best-effort), then clears every
 * piece of local/sensitive state regardless of whether the request succeeded,
 * and redirects to /login. Use this instead of calling `clearSession()` alone.
 */
export function useLogout() {
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const logout = useCallback(() => {
    setIsLoggingOut(true)
    authService.invalidatePendingRefresh()
    const logoutRequest = authService.logout().catch(() => {
      // The user must be logged out locally even if the API call fails
      // (network error, already-expired token, etc.).
    })
    broadcastLogout()

    void logoutRequest.finally(() => {
      clearLocalSession()
      setIsLoggingOut(false)
      void navigate(ROUTES.login, { replace: true })
    })
  }, [navigate])

  return { logout, isLoggingOut }
}

export function LogoutBroadcastListener() {
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') {
      return
    }

    const channel = new BroadcastChannel(LOGOUT_CHANNEL)
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.data !== 'logout') {
        return
      }

      clearLocalSession()
      void import('@/app/router').then(({ router }) =>
        router.navigate(ROUTES.login, { replace: true }),
      )
    }

    channel.addEventListener('message', handleMessage)
    return () => {
      channel.removeEventListener('message', handleMessage)
      channel.close()
    }
  }, [])

  return null
}
