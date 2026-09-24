import { useState } from 'react'
import { Badge } from '@/design-system'
import { CommandItemRow } from '@/modules/tables/components/CommandItem/CommandItem'
import type { Account, AccountItemAllocation, Order, OrderItem } from '@/modules/tables/types'
import { isDraftOrder } from '@/modules/tables/utils/orderStatus'
import {
  getItemUnitParts,
  orderActiveItems,
  orderDeliveryLabel,
  orderLineTotal,
  orderServiceModeLabel,
  orderUnitTotals,
} from '@/modules/tables/utils/itemUnitStatus'
import { formatCurrency } from '@/utils/formatCurrency'
import { formatTime } from '@/utils/formatTime'

interface CommandCardProps {
  order: Order
  accounts: Account[]
  allocations?: AccountItemAllocation[]
  busy?: boolean
  onEdit?: (item: OrderItem) => void
  onRemove?: (item: OrderItem) => void
  onCancel?: (item: OrderItem) => void
  onMove?: (item: OrderItem) => void
  onServe?: (item: OrderItem) => void
}

export function CommandCard({ order, accounts, allocations = [], busy, onEdit, onRemove, onCancel, onMove, onServe }: CommandCardProps) {
  const [trackingOpen, setTrackingOpen] = useState(false)
  const isDraft = isDraftOrder(order)
  const visibleItems = order.items
  const totals = orderUnitTotals(order)
  const productCount = orderActiveItems(order).length
  const modeLabel = orderServiceModeLabel(order)
  const deliveryLabel = orderDeliveryLabel(order)

  return (
    <section className={`tables-command${isDraft ? ' tables-command--draft' : ''}`}>
      <div className="tables-command__head">
        <div>
          <p className="tables-command__title">
            {isDraft ? 'Pedido actual (borrador)' : `Comanda #${order.number}`}
          </p>
          <p className="tables-card__meta">
            {isDraft ? 'Aún no se envía a cocina' : formatTime(order.sentAt ?? order.createdAt)}
            {` · ${productCount} producto${productCount === 1 ? '' : 's'}`}
            {totals.quantity > 0 ? ` · ${totals.quantity} unidad${totals.quantity === 1 ? '' : 'es'}` : ''}
          </p>
        </div>
        <div className="tables-command__badges">
          {isDraft ? (
            <Badge>Pendiente de envío</Badge>
          ) : (
            <Badge variant={deliveryLabel === 'Entrega completada' ? 'success' : deliveryLabel === 'Cancelada' ? 'danger' : 'info'}>
              {deliveryLabel}
            </Badge>
          )}
          {modeLabel ? <Badge variant="default">{modeLabel}</Badge> : null}
        </div>
      </div>
      {visibleItems.map((item) => (
        <CommandItemRow
          key={item.id}
          item={item}
          accounts={accounts}
          allocations={allocations}
          busy={busy}
          onEdit={onEdit}
          onRemove={onRemove}
          onCancel={onCancel}
          onMove={onMove}
          onServe={onServe}
        />
      ))}
      {!isDraft ? (
        <>
          <button
            type="button"
            className="tables-command__track-toggle"
            aria-expanded={trackingOpen}
            onClick={() => setTrackingOpen((open) => !open)}
          >
            <span aria-hidden>{trackingOpen ? '▼' : '▶'}</span>
            {trackingOpen ? 'Ocultar seguimiento' : 'Ver seguimiento'}
          </button>
          {trackingOpen ? <CommandTracking order={order} /> : null}
        </>
      ) : null}
      <div className="tables-command__foot">
        <span>
          {isDraft
            ? `${totals.quantity} unidad${totals.quantity === 1 ? '' : 'es'} pendientes de envío`
            : `${totals.served} de ${totals.quantity} unidades entregadas`}
        </span>
        <strong>Total comanda {formatCurrency(orderLineTotal(order))}</strong>
      </div>
    </section>
  )
}

function CommandTracking({ order }: { order: Order }) {
  const items = order.items
  const totals = orderUnitTotals(order)
  const areas = [...new Set(items.map((item) => item.kitchenAreaName).filter(Boolean))]
  const modeLabel = orderServiceModeLabel(order)
  const sentAt = order.sentAt ?? items.find((item) => item.sentAt)?.sentAt

  return (
    <div className="tables-command__tracking">
      {sentAt ? (
        <p className="tables-card__meta">Enviado a cocina: {formatTime(sentAt)}</p>
      ) : null}
      {areas.length > 0 ? <p className="tables-card__meta">Área: {areas.join(', ')}</p> : null}
      {modeLabel ? <p className="tables-card__meta">Modalidad: {modeLabel}</p> : null}
      {totals.quantity > 0 ? (
        <p className="tables-card__meta">
          Avance: {totals.prepared} de {totals.quantity} preparadas · {totals.served} de {totals.quantity} entregadas
        </p>
      ) : null}
      <ul className="tables-command__tracking-list">
        {items.map((item) => {
          const parts = getItemUnitParts(item)
          return (
            <li key={item.id}>
              <strong>
                {item.quantity}× {item.productName}
              </strong>
              <span>
                {item.kitchenAreaName}
                {item.sentAt ? ` · Envío ${formatTime(item.sentAt)}` : ''}
              </span>
              <span>{parts.map((part) => `${part.qty} ${part.label}`).join(' · ')}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
