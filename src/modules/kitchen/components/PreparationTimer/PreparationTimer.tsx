import { memo } from 'react'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import {
  formatClock,
  remainingSeconds,
  semaphoreLabel,
  semaphoreTone,
  targetSeconds,
  preparationElapsedSeconds,
} from '@/modules/kitchen/utils/kitchenTime'

export const PreparationTimer = memo(function PreparationTimer({ item }: { item: KitchenItem }) {
  const now = useKitchenNow()
  if (item.status !== 'IN_PREPARATION' || !item.preparationStartedAt) {
    return null
  }
  const tone = semaphoreTone(item, now)
  const elapsed = preparationElapsedSeconds(item, now)
  const target = targetSeconds(item)
  return (
    <div className={`kitchen-timer kitchen-timer--${tone.toLowerCase()}`}>
      <span className="kitchen-timer__clock">
        {formatClock(elapsed)} / {formatClock(target)}
      </span>
      <span className="kitchen-timer__tone">{semaphoreLabel(tone)}</span>
      <span className="kitchen-timer__tone">{formatClock(remainingSeconds(item, now))} rest.</span>
    </div>
  )
})
