import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { env } from '@/config/env'
import { queryKeys } from '@/constants/queryKeys'
import { websocketClient } from '@/services/websocket/websocketClient'
import { WEBSOCKET_EVENTS } from '@/services/websocket/websocketEvents'

/**
 * Single KDS realtime subscription. Does not open extra sockets per card.
 * Connects only when Laravel mocks are off.
 */
export function useKitchenRealtime(enabled: boolean): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled || env.kitchenUseMocks) {
      return
    }

    websocketClient.connect()
    const unsubscribeItem = websocketClient.on(WEBSOCKET_EVENTS.KITCHEN_ITEM_UPDATED, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board })
      void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.coordination })
      void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.dispatch })
    })
    const unsubscribeReady = websocketClient.on(WEBSOCKET_EVENTS.KITCHEN_READY_TO_SERVE, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.dispatch })
    })

    return () => {
      unsubscribeItem()
      unsubscribeReady()
    }
  }, [enabled, queryClient])
}
