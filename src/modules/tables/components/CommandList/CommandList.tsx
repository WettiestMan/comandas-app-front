import { Button, EmptyState } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import { CommandCard } from '@/modules/tables/components/CommandCard/CommandCard'
import type { Account, AccountItemAllocation, Order, OrderItem } from '@/modules/tables/types'
import { isDraftOrder, isSentOrder } from '@/modules/tables/utils/orderStatus'
import { ClipboardList } from 'lucide-react'

interface CommandListProps {
  orders: Order[]
  accounts: Account[]
  allocations: AccountItemAllocation[]
  busy?: boolean
  onAddOrder: () => void
  onEditItem?: (item: OrderItem) => void
  onRemoveItem?: (item: OrderItem) => void
  onCancelItem?: (item: OrderItem) => void
  onMoveItem?: (item: OrderItem) => void
  onServeItem?: (item: OrderItem) => void
}

export function CommandList({
  orders,
  accounts,
  allocations,
  busy,
  onAddOrder,
  onEditItem,
  onRemoveItem,
  onCancelItem,
  onMoveItem,
  onServeItem,
}: CommandListProps) {
  const sent = orders.filter(isSentOrder)
  const draft = orders.find((order) => isDraftOrder(order) && order.items.length > 0)

  return (
    <section className="tables-panel tables-panel--commands">
      <div className="tables-panel__header">
        <h2 className="tables-panel__title">Pedidos / comandas</h2>
        <Can permission={PERMISSIONS.COMANDAS_CREAR}>
          <Button onClick={onAddOrder} disabled={busy}>
            + Agregar pedido
          </Button>
        </Can>
      </div>
      {orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Aún no hay pedidos"
          description="Agrega el primer pedido. Se asociará a la cuenta seleccionada."
          action={
            <Can permission={PERMISSIONS.COMANDAS_CREAR}>
              <Button onClick={onAddOrder}>+ Agregar pedido</Button>
            </Can>
          }
        />
      ) : null}
      {draft && draft.items.length > 0 ? (
        <div className="tables-command-group">
          <h3 className="tables-command-group__title">Pendiente de envío</h3>
          <CommandCard
            order={draft}
            accounts={accounts}
            allocations={allocations}
            busy={busy}
            onEdit={onEditItem}
            onRemove={onRemoveItem}
          />
        </div>
      ) : null}
      {sent.length > 0 ? (
        <div className="tables-command-group">
          {draft ? <h3 className="tables-command-group__title">Enviadas a cocina</h3> : null}
          {sent.map((order) => (
            <CommandCard
              key={order.id}
              order={order}
              accounts={accounts}
              allocations={allocations}
              busy={busy}
              onCancel={onCancelItem}
              onMove={onMoveItem}
              onServe={onServeItem}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}
