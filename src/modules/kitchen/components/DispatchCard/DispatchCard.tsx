import { Button } from '@/design-system'
import { Check } from 'lucide-react'
import type { DispatchGroup } from '@/modules/kitchen/types/kitchen.types'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import { elapsedSeconds, formatClock } from '@/modules/kitchen/utils/kitchenTime'
import { formatTime } from '@/utils/formatTime'

interface DispatchCardProps {
  group: DispatchGroup
  busy?: boolean
  onServe: (ids: string[]) => void
}

export function DispatchCard({ group, busy, onServe }: DispatchCardProps) {
  const now = useKitchenNow()
  return (
    <article className="kitchen-card">
      <h3 className="kitchen-card__title">Mesa {group.tableName}</h3>
      <p className="kitchen-item__meta">{COURSE_LABELS[group.serviceCourse]} · {group.waiterName}</p>
      <ul className="kitchen-item__mods kitchen-dispatch__list">
        {group.items.map((item) => (
          <li key={item.id}>
            <Check size={14} aria-hidden /> {item.quantity} × {item.product.name}
          </li>
        ))}
      </ul>
      <p className="kitchen-item__meta">
        Listos desde {formatTime(group.readyToServeAt)} · Esperando mesero {formatClock(elapsedSeconds(group.readyToServeAt, now))}
      </p>
      <Button size="lg" disabled={busy} onClick={() => onServe(group.items.map((item) => item.id))}>
        Marcar como servido
      </Button>
    </article>
  )
}
