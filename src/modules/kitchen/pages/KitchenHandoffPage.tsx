import { useEffect, useMemo, useState } from 'react'
import { EmptyState, PageHeader, Spinner, Button, Can } from '@/design-system'
import { Check, Layers, Truck } from 'lucide-react'
import { PERMISSIONS } from '@/constants/permissions'
import { PASS_MODE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { useKitchenMutations, useKitchenPass } from '@/modules/kitchen/hooks/useKitchen'
import type { KitchenItem, PassOrder, PassTable } from '@/modules/kitchen/types/kitchen.types'
import { passItemDeliveryAction, passItemLines, passProgressLabel, tableCodeOf } from '@/modules/kitchen/utils/passGrouping'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/kitchen.css'

type PassTab = 'active' | 'completed'

export function KitchenHandoffPage() {
  const [tab, setTab] = useState<PassTab>('active')
  const query = useKitchenPass(1)
  const mutations = useKitchenMutations()
  const busy = mutations.serve.isPending || mutations.serveOrder.isPending
  const tables = tab === 'active' ? (query.data?.tables ?? []) : (query.data?.completed ?? [])
  const mutationError = mutations.serve.error ?? mutations.serveOrder.error

  return (
    <section className="kitchen-page kitchen-page--pass">
      <PageHeader title="Pase / Entrega" description="Pedidos agrupados por mesa y envío a cocina." />
      <div className="kitchen-status-row">
        <div className="kitchen-view-toggle" role="tablist" aria-label="Pase y entrega">
          <button type="button" className={`kitchen-view-btn${tab === 'active' ? ' kitchen-view-btn--active' : ''}`} onClick={() => setTab('active')}>
            <Truck size={15} aria-hidden />
            Activas ({query.data?.tables.reduce((sum, table) => sum + table.orders.length, 0) ?? 0})
          </button>
          <button type="button" className={`kitchen-view-btn${tab === 'completed' ? ' kitchen-view-btn--active' : ''}`} onClick={() => setTab('completed')}>
            <Check size={15} aria-hidden />
            Completadas ({query.data?.completed.reduce((sum, table) => sum + table.orders.length, 0) ?? 0})
          </button>
        </div>
      </div>
      {query.isLoading ? <Spinner size="md" label="Cargando pase" /> : null}
      {query.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(query.error)}</p> : null}
      {mutationError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(mutationError)}</p> : null}

      {!query.isLoading && tables.length === 0 ? (
        <EmptyState
          icon={tab === 'active' ? Layers : Check}
          title={tab === 'active' ? 'Sin comandas activas' : 'Sin comandas completadas'}
          description={
            tab === 'active'
              ? 'Cuando cocina envíe o prepare productos, las comandas aparecerán agrupadas por mesa.'
              : 'Las comandas totalmente entregadas se conservan aquí. No se cierra la mesa al completar la entrega.'
          }
        />
      ) : (
        <div className="pass-board">
          {tables.map((table) => (
            <PassTableBlock
              key={table.tableId || table.tableSessionId}
              table={table}
              tab={tab}
              busy={busy}
              onServe={(item, quantity) => mutations.serve.mutate({ id: item.id, quantity, version: item.kitchenVersion })}
              onServeOrder={(order) =>
                mutations.serveOrder.mutate({
                  orderId: order.orderId,
                  token: `${order.jointQuantity}-${order.items.map((item) => item.kitchenVersion).join('-')}`,
                })
              }
            />
          ))}
        </div>
      )}

    </section>
  )
}

function PassTableBlock({
  table,
  tab,
  busy,
  onServe,
  onServeOrder,
}: {
  table: PassTable
  tab: PassTab
  busy: boolean
  onServe: (item: KitchenItem, quantity: number) => void
  onServeOrder: (order: PassOrder) => void
}) {
  return (
    <section className="pass-table">
      <header className="pass-table__head">
        <span className="pass-table__chip">
          <span>Mesa</span>
          <strong>{table.tableCode || tableCodeOf(table.tableName)}</strong>
        </span>
        <div>
          <h2 className="pass-table__title">{table.tableName.startsWith('Mesa') ? table.tableName : `Mesa ${table.tableName}`}</h2>
          <p className="pass-table__meta">
            {table.waiterName ? `Mesero ${table.waiterName}` : 'Mesero sin asignar'}
            {' · '}
            {table.activeOrderCount} {table.activeOrderCount === 1 ? 'comanda' : 'comandas'}
          </p>
        </div>
      </header>
      <div className="pass-table__orders">
        {table.orders.map((order) => (
          <PassOrderCard key={order.key} order={order} readonly={tab === 'completed'} busy={busy} onServe={onServe} onServeOrder={onServeOrder} />
        ))}
      </div>
    </section>
  )
}

function PassOrderCard({
  order,
  readonly,
  busy,
  onServe,
  onServeOrder,
}: {
  order: PassOrder
  readonly: boolean
  busy: boolean
  onServe: (item: KitchenItem, quantity: number) => void
  onServeOrder: (order: PassOrder) => void
}) {
  const sentLabel = order.sentAt
    ? new Date(order.sentAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
    : 'Sin registro'

  return (
    <article className="pass-order">
      <header className="pass-order__head">
        <div>
          <h3 className="pass-order__title">Comanda #{order.orderNumber}</h3>
          <p className="pass-order__meta">Envío {sentLabel}</p>
        </div>
        <span className="pass-order__mode">{PASS_MODE_LABELS[order.serviceMode]}</span>
      </header>

      <ul className="pass-order__items">
        {order.items.map((item) => (
          <PassProductRow key={item.id} item={item} order={order} readonly={readonly} busy={busy} onServe={onServe} />
        ))}
      </ul>

      <footer className="pass-order__foot">
        <div>
          <p className="pass-order__progress">{passProgressLabel(order)}</p>
          {!readonly && order.blockReason ? <p className="pass-order__block">{order.blockReason}</p> : null}
        </div>
        {readonly || order.serviceMode !== 'COORDINATED' ? (
          order.completed ? <span className="pass-order__done">Entrega confirmada</span> : null
        ) : (
          <Can permission={PERMISSIONS.KDS_GESTIONAR}>
            <Button
              className="pass-order__joint"
              disabled={busy || !order.canConfirmJoint || order.jointQuantity < 1}
              onClick={() => onServeOrder(order)}
            >
              {order.canConfirmJoint
                ? order.jointQuantity === 1
                  ? 'Confirmar entrega de 1'
                  : `Confirmar entrega de ${order.jointQuantity}`
                : 'Confirmar entrega conjunta'}
            </Button>
          </Can>
        )}
      </footer>
    </article>
  )
}

function PassProductRow({
  item,
  order,
  readonly,
  busy,
  onServe,
}: {
  item: KitchenItem
  order: PassOrder
  readonly: boolean
  busy: boolean
  onServe: (item: KitchenItem, quantity: number) => void
}) {
  const max = item.toServeQty
  const deliveryAction = passItemDeliveryAction(item)
  const [qty, setQty] = useState(Math.max(1, Math.min(1, max || 1)))
  const lines = useMemo(() => passItemLines(item, order), [item, order])

  useEffect(() => {
    setQty((current) => Math.min(Math.max(1, current), Math.max(1, max)))
  }, [max])

  return (
    <li className="pass-item">
      <div className="pass-item__info">
        <p className="pass-item__name">
          {item.quantity} × {item.product.name}
        </p>
        {item.accountLabel && item.accountLabel !== 'Cuenta General' ? <p className="pass-item__extra">Comensal {item.accountLabel}</p> : null}
        {item.modifiers.length > 0 || item.removedIngredients.length > 0 ? (
          <p className="pass-item__extra">{[...item.modifiers, ...item.removedIngredients.map((value) => `Sin ${value}`)].join(' · ')}</p>
        ) : null}
        {item.notes ? <p className="pass-item__extra">{item.notes}</p> : null}
        {item.allergens.length > 0 ? <p className="pass-item__allergen">Alergias: {item.allergens.join(', ')}</p> : null}
        <div className="pass-item__lines">
          {lines.map((line) => (
            <p key={line.text} className={`pass-item__line pass-item__line--${line.tone}`}>
              {line.text}
            </p>
          ))}
        </div>
      </div>
      {!readonly && order.serviceMode === 'AS_READY' && deliveryAction !== 'done' ? (
        <Can permission={PERMISSIONS.KDS_GESTIONAR}>
          <div className="pass-item__action">
            {max > 1 ? (
              <select className="kitchen-qty-select" value={qty} disabled={busy || max < 1} aria-label="Cantidad a entregar" onChange={(event) => setQty(Number(event.target.value))}>
                {Array.from({ length: max }, (_, index) => index + 1).map((option) => (
                  <option key={option} value={option}>
                    {option} {option === 1 ? 'unidad' : 'unidades'}
                  </option>
                ))}
              </select>
            ) : max < 1 ? (
              <span className="pass-item__disabled">0 disponibles</span>
            ) : null}
            <Button disabled={busy || max < 1} onClick={() => onServe(item, max < 1 ? 0 : qty)}>
              {max < 1 ? 'Esperando preparación' : qty === 1 ? 'Entregar 1' : `Entregar ${qty}`}
            </Button>
          </div>
        </Can>
      ) : null}
    </li>
  )
}
