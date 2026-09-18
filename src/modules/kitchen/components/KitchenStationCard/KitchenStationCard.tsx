import { Button, Can } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Check, Clock3 } from 'lucide-react'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import type { KitchenStationGroup } from '@/modules/kitchen/utils/kitchenStatus'
import { formatDurationMs, isDelayedItem, stationElapsedMs } from '@/modules/kitchen/utils/kitchenTime'

interface KitchenStationCardProps {
  group: KitchenStationGroup
  dispatched?: boolean
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
}

function chipLabel(status: KitchenItem['status']): string {
  if (status === 'SERVED') return 'SERVED'
  if (status === 'IN_PREPARATION' || status === 'WAITING_COORDINATION') return 'IN_PREPARATION'
  if (status === 'READY' || status === 'READY_TO_SERVE') return 'READY'
  return 'PENDING'
}

function statusClass(status: KitchenItem['status']): string {
  if (status === 'SERVED' || status === 'READY' || status === 'READY_TO_SERVE') return 'kitchen-station__chip--ok'
  if (status === 'IN_PREPARATION' || status === 'WAITING_COORDINATION') return 'kitchen-station__chip--warn'
  return 'kitchen-station__chip--wait'
}

function cardTone(group: KitchenStationGroup, dispatched: boolean): string {
  if (dispatched || group.items.every((item) => item.status === 'SERVED')) return 'kitchen-station--served'
  if (group.items.every((item) => item.status === 'READY' || item.status === 'WAITING_COORDINATION' || item.status === 'READY_TO_SERVE' || item.status === 'SERVED')) {
    return 'kitchen-station--ready'
  }
  if (group.items.some((item) => item.status === 'IN_PREPARATION')) return 'kitchen-station--prep'
  return 'kitchen-station--pending'
}

function tableCodeOf(name: string): string {
  return name.replace(/^Mesa\s+/i, '').trim() || name
}

export function KitchenStationCard({ group, dispatched, busy, onStart, onReady }: KitchenStationCardProps) {
  const now = useKitchenNow()
  const elapsedMs = stationElapsedMs(group.items, now, Boolean(dispatched))
  const elapsed = formatDurationMs(elapsedMs)
  const allReady = group.readyCount >= group.total && group.total > 0
  const delayed = group.items.some((item) => isDelayedItem(item, now)) || elapsedMs > Math.max(...group.items.map((item) => item.preparationTimeMinutes), 15) * 60_000
  const tableCode = tableCodeOf(group.tableName)
  const timerClass = [
    'kitchen-station__timer',
    allReady && !dispatched ? 'kitchen-station__timer--ok' : '',
    dispatched ? 'kitchen-station__timer--served' : '',
    delayed && !allReady && !dispatched ? 'kitchen-station__timer--late' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article className={`kitchen-station ${cardTone(group, Boolean(dispatched))}`}>
      <header className="kitchen-station__head">
        <div className="kitchen-station__identity">
          <span className="kitchen-station__mesa">
            <span>Mesa</span>
            <strong>{tableCode}</strong>
          </span>
          <div>
            <h2 className="kitchen-station__title">Mesa {tableCode}</h2>
            <p className="kitchen-station__account">
              {group.accountLabel} ({group.items.length})
            </p>
          </div>
        </div>
        <span className={timerClass}>
          <Clock3 size={14} aria-hidden />
          {elapsed}
          {allReady && !dispatched ? ' (LISTO)' : dispatched ? ' (SERVIDO)' : ''}
        </span>
      </header>

      <ul className="kitchen-station__items">
        {group.items.map((item) => (
          <li
            key={item.id}
            className={`kitchen-station__item${item.status === 'IN_PREPARATION' || item.status === 'WAITING_COORDINATION' ? ' kitchen-station__item--prep' : ''}`}
          >
            <div>
              <p className="kitchen-station__dish">
                {item.quantity}x {item.product.name}
              </p>
              {item.modifiers.length > 0 || item.removedIngredients.length > 0 ? (
                <p className="kitchen-station__mods">
                  {[...item.modifiers, ...item.removedIngredients].join(' · ')}
                </p>
              ) : null}
              {item.allergens.length > 0 ? (
                <p className="kitchen-station__allergen">Alergias: {item.allergens.join(', ')}</p>
              ) : null}
            </div>
            <div className="kitchen-station__side">
              <span className={`kitchen-station__chip ${statusClass(item.status)}`}>{chipLabel(item.status)}</span>
              <Can permission={PERMISSIONS.KDS_GESTIONAR}>
                {item.status === 'PENDING' && !dispatched ? (
                  <span className="kitchen-station__action">
                    <Button size="sm" disabled={busy} onClick={() => onStart(item)}>
                      Iniciar
                    </Button>
                  </span>
                ) : null}
                {item.status === 'IN_PREPARATION' && !dispatched ? (
                  <span className="kitchen-station__action kitchen-station__action--ready">
                    <Button size="sm" disabled={busy} onClick={() => onReady(item)}>
                      <Check size={14} aria-hidden />
                      Marcar Listo
                    </Button>
                  </span>
                ) : null}
                {item.status === 'SERVED' ? (
                  <span className="kitchen-station__served">
                    <Check size={14} aria-hidden /> Servido
                  </span>
                ) : null}
              </Can>
            </div>
          </li>
        ))}
      </ul>

      <footer className="kitchen-station__foot">
        <span className={`kitchen-station__area kitchen-station__area--${group.kitchenArea.color || 'gray'}`}>
          Área: {group.kitchenArea.name}
        </span>
        <span>
          {group.readyCount}/{group.total} listos
        </span>
      </footer>
    </article>
  )
}
