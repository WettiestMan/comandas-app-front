import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { queryClient } from '@/app/queryClient'
import { ROUTES } from '@/constants/routes'
import { authService } from '@/modules/auth/services/auth.service'
import { websocketClient } from '@/services/websocket/websocketClient'
import { useAuthStore } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { useRestaurantStore } from '@/store/restaurant.store'

const logoutSignal = new BroadcastChannel('logout');

/**
 * Centralized logout flow: calls the backend (best-effort), then clears every
 * piece of local/sensitive state regardless of whether the request succeeded,
 * and redirects to /login. Use this instead of calling `clearSession()` alone.
 */
export function useLogout() {
  const navigate = useNavigate()
  const clearSession = useAuthStore((state) => state.clearSession)
  const clearRestaurantContext = useRestaurantStore((state) => state.clearRestaurantContext)
  const clearNotifications = useNotificationStore((state) => state.clear)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const doLogout = () => {
    clearSession()
    clearRestaurantContext()
    clearNotifications()
    queryClient.clear()
    websocketClient.disconnect()
    setIsLoggingOut(false)
    void navigate(ROUTES.login, { replace: true }) 
  }

  logoutSignal.onmessage = (event) => {
    if (event.data === 'logout') {
      doLogout()
    }
  }

  const logout = useCallback(() => {
    setIsLoggingOut(true)

    void authService
      .logout()
      .catch(() => {
        // The user must be logged out locally even if the API call fails
        // (network error, already-expired token, etc.).
      })
      .finally(() => {
        logoutSignal.postMessage('logout')
        doLogout()
      })
  }, [clearSession, clearRestaurantContext, clearNotifications, navigate])

  return { logout, isLoggingOut }
}
