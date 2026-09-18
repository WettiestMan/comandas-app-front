import { Button } from '@/design-system'
import { Check, Clock } from 'lucide-react'
import type { CoordinationGroup, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { KitchenStatusBadge } from '@/modules/kitchen/components/KitchenStatusBadge/KitchenStatusBadge'
import { ServiceModeBadge } from '@/modules/kitchen/components/KitchenBadges/KitchenBadges'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import { elapsedSeconds, formatClock, remainingSeconds } from '@/modules/kitchen/utils/kitchenTime'

interface CoordinationCardProps {
  group: CoordinationGroup
  busy?: boolean
  onReleaseItem: (item: KitchenItem) => void
  onReleaseGroup: (group: CoordinationGroup) => void
}

export function CoordinationCard({ group, busy, onReleaseItem, onReleaseGroup }: CoordinationCardProps) {
  const now = useKitchenNow()
  const percent = group.total === 0 ? 0 : Math.round((group.readyCount / group.total) * 100)

  return (
    <article className="kitchen-card">
      <header className="kitchen-ticket__top">
        <div>
          <h3 className="kitchen-card__title">Mesa {group.tableName}</h3>
          <p className="kitchen-item__meta">{group.accountLabel} · {group.waiterName}</p>
        </div>
        <ServiceModeBadge mode={group.serviceMode} />
      </header>
      <strong>{COURSE_LABELS[group.serviceCourse]}</strong>
      {group.items.map((item) => {
        const ready = item.status === 'READY' || item.status === 'WAITING_COORDINATION' || item.status === 'READY_TO_SERVE'
        return (
          <div key={item.id} className="kitchen-item">
            <p className="kitchen-item__name">
              {ready ? <Check size={16} aria-hidden /> : <Clock size={16} aria-hidden />} {item.quantity} × {item.product.name}
            </p>
            <KitchenStatusBadge status={item.status} />
            {item.status === 'WAITING_COORDINATION' ? (
              <p className="kitchen-item__meta">Listo hace {formatClock(elapsedSeconds(item.readyAt, now))}</p>
            ) : null}
            {item.status === 'IN_PREPARATION' ? (
              <p className="kitchen-item__meta">{formatClock(remainingSeconds(item, now))} restantes</p>
            ) : null}
            {item.status === 'WAITING_COORDINATION' ? (
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => onReleaseItem(item)}>
                Liberar {item.product.name} ahora
              </Button>
            ) : null}
          </div>
        )
      })}
      <div className="kitchen-progress" aria-hidden>
        <div className="kitchen-progress__bar" style={{ width: `${percent}%` }} />
      </div>
      <p className="kitchen-item__meta">
        {group.complete ? `${COURSE_LABELS[group.serviceCourse]} completos` : `Progreso ${group.readyCount} / ${group.total} platos listos`}
      </p>
      {group.complete ? (
        <Button size="lg" disabled={busy} onClick={() => onReleaseGroup(group)}>
          Liberar para servicio
        </Button>
      ) : null}
    </article>
  )
}
