import { Button, EmptyState, Select } from '@/design-system'
import type { Account, Allergen, Order, OrderItem, OrderServiceMode } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { sumMoney } from '@/modules/tables/utils/formatters'
import {
  ORDER_DELIVERY_HELP,
  ORDER_DELIVERY_LABELS,
} from '@/modules/tables/utils/orderDelivery'
import { ClipboardList } from 'lucide-react'

interface CurrentOrderProps {
  order: Order | null
  tableCode?: string
  accounts: Account[]
  account: Account
  allergens: Allergen[]
  serviceMode: OrderServiceMode
  inherited: boolean
  includeTaxInPrices: boolean
  taxPercent: number
  busy?: boolean
  saving?: boolean
  onAccountChange: (accountId: string) => void
  onServiceModeChange: (mode: OrderServiceMode) => void
  onChangeQty: (itemId: string, quantity: number) => void
  onEdit: (item: OrderItem) => void
  onRemove: (itemId: string) => void
  onSaveDraft: () => void
  onReview: () => void
}

function allergenNames(ids: string[], allergens: Allergen[]): string {
  return ids
    .map((id) => allergens.find((allergen) => allergen.id === id)?.name)
    .filter((name): name is string => Boolean(name))
    .join(', ')
}

export function CurrentOrder({
  order,
  tableCode,
  accounts,
  account,
  allergens,
  serviceMode,
  inherited,
  includeTaxInPrices,
  taxPercent,
  busy,
  saving,
  onAccountChange,
  onServiceModeChange,
  onChangeQty,
  onEdit,
  onRemove,
  onSaveDraft,
  onReview,
}: CurrentOrderProps) {
  const items = order?.items.filter((item) => item.status === 'DRAFT') ?? []
  const total = sumMoney(items.map((item) => item.lineTotal))
  const units = items.reduce((sum, item) => sum + item.quantity, 0)
  const openAccounts = accounts.filter((item) => item.status !== 'PAID' && item.status !== 'CANCELLED')

  return (
    <aside className="tables-panel tables-current" id="tables-current">
      <div className="tables-current__header">
        <div>
          <h2 className="tables-panel__title">Tu pedido</h2>
          <p className="tables-card__meta">
            Nuevo envío{tableCode ? ` · Mesa ${tableCode}` : ''}
          </p>
        </div>
        <span className="tables-current__badge">Borrador</span>
      </div>

      {openAccounts.length > 1 ? (
        <Select
          label="Cuenta destino"
          value={account.id}
          options={openAccounts.map((item) => ({ value: item.id, label: item.name }))}
          onChange={(event) => onAccountChange(event.target.value)}
          disabled={busy}
        />
      ) : (
        <p className="tables-card__meta">Se cargará a {account.name}.</p>
      )}

      {items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Sin productos" description="Agrega platos desde el catálogo." />
      ) : (
        items.map((item) => {
          const extras = [...item.modifiers.map((modifier) => modifier.optionName), ...item.removedIngredients]
          const allergies = allergenNames(item.allergenIds, allergens)
          return (
            <div className="tables-current__line" key={item.id}>
              <div className="tables-current__line-top">
                <p className="tables-item__name">{item.productName}</p>
                <strong>{formatCurrency(item.lineTotal)}</strong>
              </div>
              {extras.length > 0 ? <p className="tables-item__meta">{extras.join(' · ')}</p> : null}
              {allergies ? <p className="tables-current__allergy">Alergia declarada: {allergies}</p> : null}
              {item.notes ? <p className="tables-item__meta">{item.notes}</p> : null}
              <div className="tables-current__line-actions">
                <div className="tables-qty">
                  <button
                    type="button"
                    onClick={() => onChangeQty(item.id, item.quantity - 1)}
                    disabled={busy || item.quantity <= 1}
                    aria-label="Disminuir"
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => onChangeQty(item.id, item.quantity + 1)} disabled={busy} aria-label="Aumentar">
                    +
                  </button>
                </div>
              </div>
              <div className="tables-current__line-links">
                <button type="button" className="tables-link-back" onClick={() => onEdit(item)} disabled={busy}>
                  Editar indicaciones
                </button>
                <button type="button" className="tables-link-back" onClick={() => onRemove(item.id)} disabled={busy}>
                  Quitar
                </button>
              </div>
            </div>
          )
        })
      )}

      <div className="tables-current__delivery">
        <Select
          label="Entrega de esta comanda"
          value={serviceMode}
          options={[
            { value: 'AS_READY', label: ORDER_DELIVERY_LABELS.AS_READY },
            { value: 'COORDINATED', label: ORDER_DELIVERY_LABELS.COORDINATED },
          ]}
          onChange={(event) => onServiceModeChange(event.target.value as OrderServiceMode)}
          disabled={busy}
          hint={`${ORDER_DELIVERY_HELP[serviceMode]} ${inherited ? 'Heredada de la mesa.' : 'Este cambio aplica únicamente a esta comanda.'}`}
        />
      </div>

      <div className="tables-current__totals">
        <div>
          <p className="tables-current__units">
            {units === 1 ? '1 unidad' : `${units} unidades`}
          </p>
          <p className="tables-item__meta">
            {includeTaxInPrices ? 'Impuestos incluidos' : `IGV (${taxPercent}%) no incluido`}
          </p>
        </div>
        <p className="tables-summary__total">{formatCurrency(total)}</p>
      </div>

      <div className="tables-current__cta">
        <Button size="lg" disabled={items.length === 0 || busy} onClick={onReview}>
          Revisar y enviar
        </Button>
        <Button variant="secondary" loading={saving} disabled={busy} onClick={onSaveDraft}>
          Guardar borrador
        </Button>
      </div>
    </aside>
  )
}
