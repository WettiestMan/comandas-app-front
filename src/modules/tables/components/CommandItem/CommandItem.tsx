import { Button } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import type { Account, AccountItemAllocation, OrderItem } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { itemAccountLabel } from '@/modules/tables/utils/accountLines'
import { formatItemUnitStatus, getItemUnitParts, isPartialItemDelivery } from '@/modules/tables/utils/itemUnitStatus'

interface CommandItemProps {
  item: OrderItem
  accounts: Account[]
  allocations?: AccountItemAllocation[]
  busy?: boolean
  onEdit?: (item: OrderItem) => void
  onRemove?: (item: OrderItem) => void
  onCancel?: (item: OrderItem) => void
  onMove?: (item: OrderItem) => void
  onServe?: (item: OrderItem) => void
}

export function CommandItemRow({ item, accounts, allocations = [], busy, onEdit, onRemove, onCancel, onMove, onServe }: CommandItemProps) {
  const accountName = itemAccountLabel(item, accounts, allocations)
  const extras = [
    ...item.modifiers.map((modifier) => modifier.optionName),
    ...item.removedIngredients,
  ]
  const parts = getItemUnitParts(item)
  const mixed = parts.length > 1 || isPartialItemDelivery(item)
  const statusText = formatItemUnitStatus(item)

  return (
    <article className="tables-item">
      <span className="tables-item__qty" aria-hidden>
        {item.quantity}
      </span>
      <div className="tables-item__body">
        <div className="tables-item__topline">
          <p className="tables-item__name">{item.productName}</p>
          <p className="tables-item__price">{formatCurrency(item.lineTotal)}</p>
        </div>
        <div className="tables-item__subline">
          <p className="tables-item__meta">
            {item.kitchenAreaName}
            {accountName ? ` · ${accountName}` : ''}
            {extras.length > 0 ? ` · ${extras.join(', ')}` : ''}
          </p>
          <p className="tables-item__unit-price">{formatCurrency(item.unitPrice)} c/u</p>
        </div>
        {item.notes ? <p className="tables-item__meta">Obs. {item.notes}</p> : null}
        {item.allergenWarning ? <p className="tables-item__alert">Alerta de alérgeno declarada</p> : null}
        <p className={`tables-item__units${mixed ? ' tables-item__units--mixed' : ''} tables-item__units--${parts[0]?.key ?? 'pending_prep'}`}>
          {item.status !== 'DRAFT' && item.servedQty > 0 ? (
            <span className="tables-item__check" aria-hidden>
              ✓
            </span>
          ) : null}
          {item.servedQty > 0 && item.servedQty === item.quantity && !mixed
            ? `${item.servedQty} de ${item.quantity} entregadas`
            : mixed
              ? parts.map((part) => `${part.qty} ${part.label}`).join(' · ')
              : statusText}
        </p>
        <div className="tables-item__actions">
          {item.status === 'DRAFT' && onEdit ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onEdit(item)}>
              Editar
            </Button>
          ) : null}
          {item.status === 'DRAFT' && onRemove ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onRemove(item)}>
              Quitar
            </Button>
          ) : null}
          {item.status !== 'DRAFT' && item.status !== 'CANCELLED' && item.status !== 'SERVED' && onCancel ? (
            <Can permission={PERMISSIONS.COMANDAS_CANCELAR}>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => onCancel(item)}>
                Cancelar
              </Button>
            </Can>
          ) : null}
          {item.status !== 'DRAFT' && item.status !== 'CANCELLED' && onMove ? (
            <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => onMove(item)}>
                Mover a otra cuenta
              </Button>
            </Can>
          ) : null}
          {(item.toServeQty > 0 || item.status === 'READY_TO_SERVE') && onServe ? (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onServe(item)}>
              Registrar entrega{item.toServeQty > 0 ? ` (${item.toServeQty})` : ''}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
