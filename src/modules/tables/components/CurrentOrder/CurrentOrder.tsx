import { Button, EmptyState } from '@/design-system'
import type { Order } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { sumMoney } from '@/modules/tables/utils/formatters'
import { ClipboardList } from 'lucide-react'

interface CurrentOrderProps {
  order: Order | null
  accountName: string
  onChangeQty: (itemId: string, quantity: number) => void
  onRemove: (itemId: string) => void
  onConfirm: () => void
  confirming?: boolean
}

export function CurrentOrder({ order, accountName, onChangeQty, onRemove, onConfirm, confirming }: CurrentOrderProps) {
  const items = order?.items.filter((item) => item.status === 'DRAFT') ?? []
  const total = sumMoney(items.map((item) => item.lineTotal))

  return (
    <aside className="tables-panel tables-current">
      <div className="tables-panel__header">
        <h2 className="tables-panel__title">Pedido actual</h2>
      </div>
      <p className="tables-card__meta">{accountName}</p>
      {items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Sin productos" description="Agrega platos desde el catálogo." />
      ) : (
        items.map((item) => (
          <div className="tables-item" key={item.id}>
            <div />
            <div>
              <p className="tables-item__name">{item.productName}</p>
              <p className="tables-item__meta">
                {[...item.modifiers.map((modifier) => modifier.optionName), ...item.removedIngredients].join(', ')}
              </p>
              <div className="tables-qty">
                <button type="button" onClick={() => onChangeQty(item.id, item.quantity - 1)} disabled={item.quantity <= 1}>
                  −
                </button>
                <span>{item.quantity}</span>
                <button type="button" onClick={() => onChangeQty(item.id, item.quantity + 1)}>
                  +
                </button>
                <Button size="sm" variant="ghost" onClick={() => onRemove(item.id)}>
                  Quitar
                </Button>
              </div>
            </div>
            <strong>{formatCurrency(item.lineTotal)}</strong>
          </div>
        ))
      )}
      <p className="tables-summary__total">{formatCurrency(total)}</p>
      <Button size="lg" disabled={items.length === 0} loading={confirming} onClick={onConfirm}>
        Confirmar y enviar a cocina
      </Button>
    </aside>
  )
}
