import { useMemo } from 'react'
import { EmptyState } from '@/design-system'
import { CookingPot } from 'lucide-react'
import type { KitchenBoardColumn, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { KitchenTicket } from '@/modules/kitchen/components/KitchenTicket/KitchenTicket'
import { groupItemsByOrder } from '@/modules/kitchen/utils/kitchenStatus'

const TITLES: Record<KitchenBoardColumn, string> = {
  PENDING: 'Pendientes',
  IN_PREPARATION: 'Preparando',
  READY: 'Listos / Coord.',
}

interface KitchenColumnProps {
  column: KitchenBoardColumn
  items: KitchenItem[]
  active?: boolean
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
  onRelease: (item: KitchenItem) => void
  onServe: (item: KitchenItem) => void
  onCancel: (item: KitchenItem) => void
  onReject: (item: KitchenItem) => void
  onOpenHistory: (item: KitchenItem) => void
}

export function KitchenColumn({
  column,
  items,
  active,
  busy,
  onStart,
  onReady,
  onRelease,
  onServe,
  onCancel,
  onReject,
  onOpenHistory,
}: KitchenColumnProps) {
  const groups = useMemo(() => groupItemsByOrder(items), [items])
  return (
    <section className={`kitchen-column${active ? ' kitchen-column--active' : ''}`}>
      <header className="kitchen-column__head">
        <h2 className="kitchen-column__title">{TITLES[column]}</h2>
        <span className="kitchen-column__count">{items.length}</span>
      </header>
      <div className="kitchen-column__list">
        {groups.length === 0 ? (
          <EmptyState icon={CookingPot} title="Sin platos" description="No hay ítems en esta columna." />
        ) : (
          groups.map((group) => {
            const sample = group[0]
            if (!sample) return null
            return (
              <KitchenTicket
                key={sample.orderId}
                orderNumber={sample.orderNumber}
                tableName={sample.tableName}
                waiterName={sample.waiterName}
                dinerCount={sample.dinerCount}
                sentAt={sample.sentAt}
                serviceMode={sample.serviceMode}
                items={group}
                busy={busy}
                onStart={onStart}
                onReady={onReady}
                onRelease={onRelease}
                onServe={onServe}
                onCancel={onCancel}
                onReject={onReject}
                onOpenHistory={onOpenHistory}
              />
            )
          })
        )}
      </div>
    </section>
  )
}
