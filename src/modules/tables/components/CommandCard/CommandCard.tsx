import { CommandItemRow } from '@/modules/tables/components/CommandItem/CommandItem'
import type { Account, Order, OrderItem } from '@/modules/tables/types'
import { isDraftOrder } from '@/modules/tables/utils/orderStatus'
import { formatTime } from '@/utils/formatTime'

interface CommandCardProps {
  order: Order
  accounts: Account[]
  onEdit?: (item: OrderItem) => void
  onRemove?: (item: OrderItem) => void
  onCancel?: (item: OrderItem) => void
  onMove?: (item: OrderItem) => void
  onServe?: (item: OrderItem) => void
}

export function CommandCard({ order, accounts, onEdit, onRemove, onCancel, onMove, onServe }: CommandCardProps) {
  const isDraft = isDraftOrder(order)
  const visibleItems = order.items.filter((item) => item.status !== 'CANCELLED' || true)
  return (
    <section className="tables-command">
      <div className="tables-command__head">
        <div>
          <p className="tables-command__title">
            {isDraft ? 'Pedido actual (borrador)' : `Comanda #${order.number}`}
          </p>
          <p className="tables-card__meta">
            {isDraft ? 'Aún no se envía a cocina' : formatTime(order.sentAt ?? order.createdAt)}
            {` · ${order.items.length} producto${order.items.length === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>
      {visibleItems.map((item) => (
        <CommandItemRow
          key={item.id}
          item={item}
          accounts={accounts}
          onEdit={onEdit}
          onRemove={onRemove}
          onCancel={onCancel}
          onMove={onMove}
          onServe={onServe}
        />
      ))}
    </section>
  )
}
