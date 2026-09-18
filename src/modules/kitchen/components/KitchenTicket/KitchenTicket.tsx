import { memo } from 'react'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { ServiceModeBadge } from '@/modules/kitchen/components/KitchenBadges/KitchenBadges'
import { KitchenItemCard } from '@/modules/kitchen/components/KitchenItem/KitchenItem'
import { COURSE_LABELS, SERVICE_COURSES } from '@/modules/kitchen/constants/kitchen.constants'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import { elapsedSeconds, formatClock } from '@/modules/kitchen/utils/kitchenTime'
import { formatTime } from '@/utils/formatTime'

interface KitchenTicketProps {
  orderNumber: string
  tableName: string
  waiterName: string
  dinerCount: number
  sentAt: string
  serviceMode: KitchenItem['serviceMode']
  items: KitchenItem[]
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
  onRelease: (item: KitchenItem) => void
  onServe: (item: KitchenItem) => void
  onCancel: (item: KitchenItem) => void
  onReject: (item: KitchenItem) => void
  onOpenHistory: (item: KitchenItem) => void
}

export const KitchenTicket = memo(function KitchenTicket({
  orderNumber,
  tableName,
  waiterName,
  dinerCount,
  sentAt,
  serviceMode,
  items,
  busy,
  onStart,
  onReady,
  onRelease,
  onServe,
  onCancel,
  onReject,
  onOpenHistory,
}: KitchenTicketProps) {
  const now = useKitchenNow()
  const waiting = formatClock(elapsedSeconds(sentAt, now))

  return (
    <article className="kitchen-ticket">
      <header className="kitchen-ticket__top">
        <div>
          <h3 className="kitchen-ticket__order">Comanda #{orderNumber}</h3>
          <p className="kitchen-ticket__meta">
            Mesa {tableName}
            {waiterName ? ` · ${waiterName}` : null}
            {dinerCount ? ` · ${dinerCount} comensales` : null}
          </p>
        </div>
        <time dateTime={sentAt}>{formatTime(sentAt)}</time>
      </header>
      <div className="kitchen-badge-row">
        <ServiceModeBadge mode={serviceMode} />
        <span className="kitchen-item__meta">Esperando {waiting}</span>
      </div>
      {SERVICE_COURSES.map((course) => {
        const courseItems = items.filter((item) => item.serviceCourse === course)
        if (courseItems.length === 0) return null
        return (
          <section key={course} className="kitchen-ticket__course">
            <p className="kitchen-ticket__course-title">{COURSE_LABELS[course]}</p>
            {courseItems.map((item) => (
              <KitchenItemCard
                key={item.id}
                item={item}
                compact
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
          </section>
        )
      })}
    </article>
  )
})
