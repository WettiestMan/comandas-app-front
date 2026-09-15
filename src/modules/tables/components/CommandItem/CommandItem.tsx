import { Badge, Button } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import { ORDER_ITEM_STATUS_BADGE, ORDER_ITEM_STATUS_LABELS } from '@/modules/tables/constants/labels'
import type { Account, OrderItem } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { useElapsedTime } from '@/modules/tables/hooks/useElapsedTime'

interface CommandItemProps {
  item: OrderItem
  accounts: Account[]
  onEdit?: (item: OrderItem) => void
  onRemove?: (item: OrderItem) => void
  onCancel?: (item: OrderItem) => void
  onMove?: (item: OrderItem) => void
  onServe?: (item: OrderItem) => void
}

export function CommandItemRow({ item, accounts, onEdit, onRemove, onCancel, onMove, onServe }: CommandItemProps) {
  const elapsed = useElapsedTime(item.sentAt)
  const accountName = accounts.find((account) => account.id === item.accountId)?.name
  const extras = [
    ...item.modifiers.map((modifier) => modifier.optionName),
    ...item.removedIngredients,
  ]

  return (
    <article className="tables-item">
      {item.productImageUrl ? (
        <img className="tables-item__thumb" src={item.productImageUrl} alt="" />
      ) : (
        <span className="tables-item__thumb" aria-hidden />
      )}
      <div>
        <p className="tables-item__name">
          {item.quantity}× {item.productName}
        </p>
        <p className="tables-item__meta">
          {item.kitchenAreaName}
          {accountName ? ` · ${accountName}` : ''}
          {extras.length > 0 ? ` · ${extras.join(', ')}` : ''}
          {item.notes ? ` · ${item.notes}` : ''}
        </p>
        {item.allergenWarning ? <p className="tables-item__meta">Alerta de alérgeno declarada</p> : null}
        <div className="tables-item__actions">
          {item.status === 'DRAFT' && onEdit ? (
            <Button size="sm" variant="ghost" onClick={() => onEdit(item)}>
              Editar
            </Button>
          ) : null}
          {item.status === 'DRAFT' && onRemove ? (
            <Button size="sm" variant="ghost" onClick={() => onRemove(item)}>
              Quitar
            </Button>
          ) : null}
          {item.status !== 'DRAFT' && item.status !== 'CANCELLED' && item.status !== 'SERVED' && onCancel ? (
            <Can permission={PERMISSIONS.COMANDAS_CANCELAR}>
              <Button size="sm" variant="ghost" onClick={() => onCancel(item)}>
                Cancelar
              </Button>
            </Can>
          ) : null}
          {item.status !== 'DRAFT' && item.status !== 'CANCELLED' && onMove ? (
            <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
              <Button size="sm" variant="ghost" onClick={() => onMove(item)}>
                Mover
              </Button>
            </Can>
          ) : null}
          {(item.status === 'READY' || item.status === 'READY_TO_SERVE' || item.status === 'WAITING_COORDINATION') && onServe ? (
            <Button size="sm" variant="secondary" onClick={() => onServe(item)}>
              Marcar servido
            </Button>
          ) : null}
        </div>
      </div>
      <div>
        <Badge variant={ORDER_ITEM_STATUS_BADGE[item.status]}>{ORDER_ITEM_STATUS_LABELS[item.status]}</Badge>
        <p className="tables-item__name">{formatCurrency(item.lineTotal)}</p>
        {item.sentAt && item.status !== 'SERVED' && item.status !== 'CANCELLED' ? (
          <p className="tables-item__meta">{elapsed}</p>
        ) : null}
      </div>
    </article>
  )
}
