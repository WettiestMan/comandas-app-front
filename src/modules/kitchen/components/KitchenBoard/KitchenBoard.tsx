import type { KitchenBoardColumn, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { KitchenColumn } from '@/modules/kitchen/components/KitchenColumn/KitchenColumn'
import { itemsInColumn } from '@/modules/kitchen/utils/kitchenStatus'

interface KitchenBoardProps {
  items: KitchenItem[]
  activeTab: KitchenBoardColumn
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
  onRelease: (item: KitchenItem) => void
  onServe: (item: KitchenItem) => void
  onCancel: (item: KitchenItem) => void
  onReject: (item: KitchenItem) => void
  onOpenHistory: (item: KitchenItem) => void
}

const COLUMNS: KitchenBoardColumn[] = ['PENDING', 'IN_PREPARATION', 'READY']

export function KitchenBoardView({
  items,
  activeTab,
  busy,
  onStart,
  onReady,
  onRelease,
  onServe,
  onCancel,
  onReject,
  onOpenHistory,
}: KitchenBoardProps) {
  return (
    <div className="kitchen-board">
      {COLUMNS.map((column) => (
        <KitchenColumn
          key={column}
          column={column}
          items={itemsInColumn(items, column)}
          active={activeTab === column}
          busy={busy}
          onStart={onStart}
          onReady={onReady}
          onRelease={onRelease}
          onServe={onServe}
          onCancel={onCancel}
          onReject={onReject}
          onOpenHistory={onOpenHistory}
        />
      ))}
    </div>
  )
}
