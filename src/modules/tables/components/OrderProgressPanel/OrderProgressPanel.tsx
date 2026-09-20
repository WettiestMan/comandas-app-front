import type { OrderItem } from '@/modules/tables/types'

interface OrderProgressPanelProps {
  items: OrderItem[]
  onServe: (item: OrderItem) => void
}

function groupLabel(item: OrderItem): string {
  if (item.status === 'CANCELLED' || item.status === 'REJECTED') return 'Cancelados'
  if (item.status === 'SERVED' && item.toServeQty < 1) return 'Entregados'
  if (item.toServeQty > 0) return 'Listos para entregar'
  if (item.toReleaseQty > 0) return 'Pendientes de liberar'
  if (item.status === 'IN_PREPARATION' || item.startedAt) return 'En preparación'
  if (item.status === 'DRAFT') return 'Borrador'
  return 'Pendientes'
}

const ORDER = ['Listos para entregar', 'Pendientes de liberar', 'En preparación', 'Pendientes', 'Entregados', 'Borrador', 'Cancelados']

export function OrderProgressPanel({ items, onServe }: OrderProgressPanelProps) {
  const grouped = new Map<string, OrderItem[]>()
  for (const item of items) {
    const label = groupLabel(item)
    const current = grouped.get(label) ?? []
    current.push(item)
    grouped.set(label, current)
  }
  const ready = items.reduce((sum, item) => sum + item.toServeQty, 0)

  return (
    <section className="tables-panel">
      <div className="tables-panel__header">
        <h2 className="tables-panel__title">Estado del pedido</h2>
        {ready > 0 ? <span className="tables-card__ready">{ready} listos para entregar</span> : null}
      </div>
      {ORDER.filter((label) => grouped.has(label)).map((label) => (
        <div key={label} className="tables-progress-group">
          <h3 className="tables-panel__title">{label}</h3>
          {(grouped.get(label) ?? []).map((item) => (
            <article key={item.id} className="tables-item">
              <div>
                <p className="tables-item__name">
                  {item.quantity}× {item.productName}
                </p>
                <p className="tables-item__meta">
                  Prep. {item.preparedQty} · Lib. {item.releasedQty} · Ent. {item.servedQty}
                  {item.toReleaseQty > 0 ? ' · Coordinado sin liberar' : ''}
                </p>
              </div>
              {item.toServeQty > 0 ? (
                <button type="button" className="tables-link-back" onClick={() => onServe(item)}>
                  Entregar {item.toServeQty}
                </button>
              ) : null}
            </article>
          ))}
        </div>
      ))}
    </section>
  )
}
