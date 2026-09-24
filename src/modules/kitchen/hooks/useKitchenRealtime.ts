import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { env } from '@/config/env'
import { queryKeys } from '@/constants/queryKeys'
import { kitchenService } from '@/modules/kitchen/services/kitchen.service'

const POLL_MS = 3_000
const FALLBACK_MS = 8_000

/**
 * Polls authenticated kitchen events. Reverb/Pusher is not installed;
 * GET /kitchen/events is the realtime channel, with query refetch as backup.
 */
export function useKitchenRealtime(enabled: boolean): { stale: boolean } {
  const queryClient = useQueryClient()
  const [stale, setStale] = useState(false)
  const afterId = useRef(0)
  const seen = useRef(new Set<number>())

  useEffect(() => {
    if (!enabled || env.kitchenUseMocks) {
      return
    }

    let cancelled = false
    let timer: number | undefined
    let failed = false

    const tick = async () => {
      try {
        const payload = await kitchenService.getEvents(afterId.current)
        if (cancelled) return
        afterId.current = Math.max(afterId.current, payload.lastId)
        failed = false
        setStale(false)
        let changed = false
        for (const event of payload.events) {
          if (seen.current.has(event.id)) continue
          seen.current.add(event.id)
          changed = true
        }
        if (changed) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board })
          void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.pass })
          void queryClient.invalidateQueries({ queryKey: queryKeys.tables.all })
        }
      } catch {
        failed = true
        if (!cancelled) setStale(true)
      }
      if (!cancelled) {
        timer = window.setTimeout(() => void tick(), failed ? FALLBACK_MS : POLL_MS)
      }
    }

    void tick()
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [enabled, queryClient])

  return { stale }
}
