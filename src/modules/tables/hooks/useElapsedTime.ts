import { useEffect, useState } from 'react'
import { formatElapsed } from '@/modules/tables/utils/formatters'

export function useElapsedTime(fromIso: string | null | undefined): string {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!fromIso) {
      return
    }
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [fromIso])

  return formatElapsed(fromIso, now)
}
