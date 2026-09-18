import { KitchenStationCard } from '@/modules/kitchen/components/KitchenStationCard/KitchenStationCard'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { groupItemsByStation } from '@/modules/kitchen/utils/kitchenStatus'

interface KitchenStationBoardProps {
  items: KitchenItem[]
  dispatched?: boolean
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
}

export function KitchenStationBoard({ items, dispatched, busy, onStart, onReady }: KitchenStationBoardProps) {
  const groups = groupItemsByStation(items)
  return (
    <div className="kitchen-stations">
      {groups.map((group) => (
        <KitchenStationCard
          key={group.key}
          group={group}
          dispatched={dispatched}
          busy={busy}
          onStart={onStart}
          onReady={onReady}
        />
      ))}
    </div>
  )
}
