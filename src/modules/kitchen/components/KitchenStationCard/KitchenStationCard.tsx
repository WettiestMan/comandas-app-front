import { useEffect, useState } from 'react'
import { Button, Can } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import type { KitchenBoardColumn, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import type { KitchenStationGroup } from '@/modules/kitchen/utils/kitchenStatus'
import { elapsedMs, formatDurationMs, isDelayedItem, stationElapsedMs } from '@/modules/kitchen/utils/kitchenTime'

interface KitchenStationCardProps {
  group: KitchenStationGroup
  tab?: KitchenBoardColumn
  dispatched?: boolean
  busy?: boolean
  onStart: (item: KitchenItem, quantity: number) => void
  onReady: (item: KitchenItem, quantity: number) => void
}

function tableCodeOf(name: string): string {
  return name.replace(/^Mesa\s+/i, '').trim() || name
}

function cardTone(group: KitchenStationGroup, dispatched: boolean): string {
  if (dispatched || group.items.every((item) => item.status === 'SERVED' && item.availableQty < 1)) return 'kitchen-station--served'
  if (group.items.some((item) => item.preparingQty > 0)) return 'kitchen-station--prep'
  if (group.items.every((item) => item.pendingQty < 1 && item.preparingQty < 1)) return 'kitchen-station--ready'
  return 'kitchen-station--pending'
}

function unitLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

function QuantityPicker({
  max,
  value,
  onChange,
  disabled,
}: {
  max: number
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  if (max <= 1) return null
  return (
    <select
      className="kitchen-qty-select"
      value={value}
      disabled={disabled}
      aria-label="Cantidad"
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {Array.from({ length: max }, (_, index) => index + 1).map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  )
}

export function KitchenStationCard({ group, tab, dispatched, busy, onStart, onReady }: KitchenStationCardProps) {
  const now = useKitchenNow()
  const elapsed = formatDurationMs(stationElapsedMs(group.items, now, Boolean(dispatched)))
  const delayed = group.items.some((item) => isDelayedItem(item, now))
  const tableCode = tableCodeOf(group.tableName)
  const sample = group.items[0]
  const preparedTotal = group.items.reduce((sum, item) => sum + item.preparedQty, 0)
  const quantityTotal = group.items.reduce((sum, item) => sum + item.quantity, 0)
  const timerClass = [
    'kitchen-station__timer',
    delayed && !dispatched ? 'kitchen-station__timer--late' : '',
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
              {sample?.batchLabel ?? `Tanda #${sample?.orderNumber}`} · {COURSE_LABELS[sample?.serviceCourse ?? 'OTHER']}
            </p>
          </div>
        </div>
      </header>

      <p className={timerClass}>Tiempo desde envío {elapsed || 'Sin registro'}</p>
      <p className="kitchen-station__meta">
        {sample?.serviceMode === 'AS_READY' ? 'Salida individual' : 'Salida conjunta'}
        {sample?.waiterName ? ` · Mesero ${sample.waiterName}` : ''}
      </p>
      <p className="kitchen-station__meta">Área {group.kitchenArea.name}</p>

      <ul className="kitchen-station__items">
        {group.items.map((item) => (
          <KitchenLine
            key={item.id}
            item={item}
            tab={tab}
            now={now}
            busy={busy}
            dispatched={dispatched}
            onStart={onStart}
            onReady={onReady}
          />
        ))}
      </ul>

      <footer className="kitchen-station__foot">
        <span className={`kitchen-station__area kitchen-station__area--${group.kitchenArea.color || 'gray'}`}>
          {group.kitchenArea.name}
        </span>
        <span>
          {preparedTotal}/{quantityTotal} preparadas
        </span>
      </footer>
    </article>
  )
}

function KitchenLine({
  item,
  tab,
  now,
  busy,
  dispatched,
  onStart,
  onReady,
}: {
  item: KitchenItem
  tab?: KitchenBoardColumn
  now: number
  busy?: boolean
  dispatched?: boolean
  onStart: (item: KitchenItem, quantity: number) => void
  onReady: (item: KitchenItem, quantity: number) => void
}) {
  const [startQty, setStartQty] = useState(1)
  const [readyQty, setReadyQty] = useState(1)
  const waitMs = item.sentAt
    ? elapsedMs(item.sentAt, item.preparationStartedAt ? new Date(item.preparationStartedAt).getTime() : now)
    : 0
  const courseMs = item.preparationStartedAt ? elapsedMs(item.preparationStartedAt, item.readyAt && item.preparingQty < 1 ? new Date(item.readyAt).getTime() : now) : 0
  const lastReadyMs = item.readyAt ? elapsedMs(item.readyAt, now) : 0
  const progress = item.quantity > 0 ? Math.round((item.preparedQty / item.quantity) * 100) : 0
  const showStart = tab === 'PENDING' && item.pendingQty > 0 && !dispatched
  const showReady = tab === 'IN_PREPARATION' && item.preparingQty > 0 && !dispatched

  useEffect(() => {
    setStartQty((current) => Math.min(Math.max(1, current), Math.max(1, item.pendingQty)))
  }, [item.pendingQty])
  useEffect(() => {
    setReadyQty((current) => Math.min(Math.max(1, current), Math.max(1, item.preparingQty)))
  }, [item.preparingQty])

  return (
    <li className={`kitchen-station__item${item.preparingQty > 0 ? ' kitchen-station__item--prep' : ''}`}>
      <div className="kitchen-station__line">
        <p className="kitchen-station__dish">
          {item.quantity} × {item.product.name}
        </p>
        {item.modifiers.length > 0 || item.removedIngredients.length > 0 ? (
          <p className="kitchen-station__mods">{[...item.modifiers, ...item.removedIngredients.map((value) => `Sin ${value}`)].join(' · ')}</p>
        ) : null}
        {item.notes ? <p className="kitchen-station__mods">{item.notes}</p> : null}
        {item.allergens.length > 0 ? <p className="kitchen-station__allergen">Alergias: {item.allergens.join(', ')}</p> : null}

        <div className="kitchen-station__breakdown">
          {item.pendingQty > 0 ? (
            <p>
              <span>{unitLabel(item.pendingQty, 'pendiente', 'pendientes')}</span>
              <span>{item.sentAt ? `Espera ${formatDurationMs(waitMs)}` : 'Sin registro'}</span>
            </p>
          ) : null}
          {item.preparingQty > 0 ? (
            <p>
              <span>{unitLabel(item.preparingQty, 'en preparación', 'en preparación')}</span>
              <span>{item.preparationStartedAt ? `En curso ${formatDurationMs(courseMs)}` : 'Sin registro'}</span>
            </p>
          ) : null}
          {item.availableQty > 0 ? (
            <p>
              <span>
                {item.serviceMode === 'AS_READY'
                  ? unitLabel(item.availableQty, 'lista para entregar', 'listas para entregar')
                  : `${unitLabel(item.availableQty, 'preparada', 'preparadas')}${item.toReleaseQty > 0 ? ' · En espera de coordinación en Pase' : ''}`}
              </span>
              <span>{item.readyAt ? `Última preparada hace ${formatDurationMs(lastReadyMs)}` : 'Sin registro'}</span>
            </p>
          ) : null}
          {item.servedQty > 0 ? (
            <p>
              <span>{unitLabel(item.servedQty, 'entregada', 'entregadas')}</span>
              <span>{item.servedAt ? `Entregada hace ${formatDurationMs(elapsedMs(item.servedAt, now))}` : 'Sin registro'}</span>
            </p>
          ) : null}
        </div>

        <Can permission={PERMISSIONS.KDS_GESTIONAR}>
          {showStart ? (
            <div className="kitchen-station__action-row">
              <QuantityPicker max={item.pendingQty} value={startQty} onChange={setStartQty} disabled={busy} />
              <Button
                className="kitchen-station__btn-start"
                disabled={busy}
                onClick={() => onStart(item, startQty)}
              >
                {startQty === 1 ? 'Iniciar 1 unidad' : `Iniciar ${startQty} unidades`}
              </Button>
            </div>
          ) : null}
          {showReady ? (
            <div className="kitchen-station__action-row">
              <QuantityPicker max={item.preparingQty} value={readyQty} onChange={setReadyQty} disabled={busy} />
              <Button
                className="kitchen-station__btn-ready"
                disabled={busy}
                onClick={() => onReady(item, readyQty)}
              >
                {readyQty === 1 ? 'Marcar 1 como preparada' : `Marcar ${readyQty} como preparadas`}
              </Button>
            </div>
          ) : null}
        </Can>

        <div className="kitchen-progress" aria-label={`Avance ${item.preparedQty} de ${item.quantity} preparadas`}>
          <div className="kitchen-progress__bar" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </li>
  )
}
