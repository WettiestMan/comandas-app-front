import { Modal } from '@/design-system'
import type { KitchenItemHistory } from '@/modules/kitchen/types/kitchen.types'
import { formatDurationMs } from '@/modules/kitchen/utils/kitchenTime'
import { formatTime } from '@/utils/formatTime'

export function ItemTimeline({
  history,
  onClose,
}: {
  history: KitchenItemHistory | null
  onClose: () => void
}) {
  return (
    <Modal open={Boolean(history)} onClose={onClose} title="Historial" size="md">
      {history ? (
        <div className="settings-stack">
          <p>
            <strong>
              {history.item.quantity} × {history.item.product.name}
            </strong>
            <span className="kitchen-item__meta">
              {' '}
              Mesa {history.item.tableName} · #{history.item.orderNumber}
            </span>
          </p>
          <div className="kitchen-timeline">
            {history.events.map((event) => (
              <div key={event.key} className="kitchen-timeline__row">
                <span>{event.label}</span>
                <span>{event.at ? formatTime(event.at) : '—'}</span>
              </div>
            ))}
          </div>
          <div className="kitchen-timeline">
            {history.durations.map((duration) => (
              <div key={duration.key} className="kitchen-duration__row">
                <span>{duration.label}</span>
                <span>{formatDurationMs(duration.ms)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
