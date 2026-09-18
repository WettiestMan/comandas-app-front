import { memo } from 'react'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { AllergenAlert } from '@/modules/kitchen/components/AllergenAlert/AllergenAlert'
import { CourseBadge, KitchenAreaBadge } from '@/modules/kitchen/components/KitchenBadges/KitchenBadges'
import { KitchenStatusBadge } from '@/modules/kitchen/components/KitchenStatusBadge/KitchenStatusBadge'
import { KitchenItemActions } from '@/modules/kitchen/components/KitchenItemActions/KitchenItemActions'
import { PreparationTimer } from '@/modules/kitchen/components/PreparationTimer/PreparationTimer'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import { elapsedSeconds, formatClock } from '@/modules/kitchen/utils/kitchenTime'
import { formatTime } from '@/utils/formatTime'

interface KitchenItemCardProps {
  item: KitchenItem
  compact?: boolean
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
  onRelease: (item: KitchenItem) => void
  onServe: (item: KitchenItem) => void
  onCancel: (item: KitchenItem) => void
  onReject: (item: KitchenItem) => void
  onOpenHistory: (item: KitchenItem) => void
}

export const KitchenItemCard = memo(function KitchenItemCard({
  item,
  compact,
  busy,
  onStart,
  onReady,
  onRelease,
  onServe,
  onCancel,
  onReject,
  onOpenHistory,
}: KitchenItemCardProps) {
  const now = useKitchenNow()
  const waiting = item.status === 'PENDING' ? elapsedSeconds(item.sentAt, now) : 0
  const waitingCoord = item.status === 'WAITING_COORDINATION' ? elapsedSeconds(item.readyAt, now) : 0
  const waitingServe = item.status === 'READY_TO_SERVE' ? elapsedSeconds(item.readyToServeAt ?? item.readyAt, now) : 0

  return (
    <article className="kitchen-item">
      <button type="button" className="kitchen-item__name" onClick={() => onOpenHistory(item)}>
        {item.quantity} × {item.product.name}
      </button>
      <div className="kitchen-badge-row">
        <CourseBadge course={item.serviceCourse} />
        {compact ? <KitchenAreaBadge area={item.kitchenArea} /> : null}
        <KitchenStatusBadge status={item.status} />
      </div>
      {item.modifiers.length > 0 ? (
        <ul className="kitchen-item__mods">
          {item.modifiers.map((modifier) => (
            <li key={modifier}>{modifier}</li>
          ))}
        </ul>
      ) : null}
      {item.removedIngredients.length > 0 ? (
        <ul className="kitchen-item__mods">
          {item.removedIngredients.map((ingredient) => (
            <li key={ingredient}>Sin {ingredient}</li>
          ))}
        </ul>
      ) : null}
      <AllergenAlert allergens={item.allergens} />
      {item.notes ? <p className="kitchen-item__meta">{item.notes}</p> : null}
      <p className="kitchen-item__meta">
        Objetivo: {item.preparationTimeMinutes} min
        {item.status === 'PENDING' ? ` · Esperando ${formatClock(waiting)}` : null}
        {item.status === 'WAITING_COORDINATION' ? ` · Esperando coordinación ${formatClock(waitingCoord)}` : null}
        {item.status === 'READY_TO_SERVE' ? ` · Esperando mesero ${formatClock(waitingServe)}` : null}
      </p>
      <PreparationTimer item={item} />
      <KitchenItemActions
        item={item}
        busy={busy}
        onStart={onStart}
        onReady={onReady}
        onRelease={onRelease}
        onServe={onServe}
        onCancel={onCancel}
        onReject={onReject}
      />
      {item.preparationStartedAt ? (
        <p className="kitchen-item__meta">
          Enviado {formatTime(item.sentAt)}
          {item.preparationStartedAt ? ` · Inició ${formatTime(item.preparationStartedAt)}` : null}
        </p>
      ) : null}
    </article>
  )
})
