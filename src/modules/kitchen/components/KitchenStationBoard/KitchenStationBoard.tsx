import { KitchenStationCard } from '@/modules/kitchen/components/KitchenStationCard/KitchenStationCard'
import type { KitchenBoardColumn, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { groupItemsByStation } from '@/modules/kitchen/utils/kitchenStatus'

interface KitchenStationBoardProps {
  items: KitchenItem[]
  tab?: KitchenBoardColumn
  dispatched?: boolean
  busy?: boolean
  onStart: (item: KitchenItem, quantity: number) => void
  onReady: (item: KitchenItem, quantity: number) => void
}

export function KitchenStationBoard({ items, tab, dispatched, busy, onStart, onReady }: KitchenStationBoardProps) {
  const groups = groupItemsByStation(items)
  return (
    <div className="kitchen-stations">
      {groups.map((group) => (
        <KitchenStationCard
          key={group.key}
          group={group}
          tab={tab}
          dispatched={dispatched}
          busy={busy}
          onStart={onStart}
          onReady={onReady}
        />
      ))}
    </div>
  )
}
