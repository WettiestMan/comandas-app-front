import { useMemo, useState } from 'react'
import { Button, Checkbox, Modal, Textarea } from '@/design-system'
import { AllergenWarning } from '@/modules/tables/components/AllergenWarning/AllergenWarning'
import { isIngredientRestrictionGroup } from '@/modules/tables/constants/catalog'
import type { AddOrderItemPayload, Allergen, Product, ProductModifierGroup } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { money } from '@/modules/tables/utils/formatters'

interface ProductConfigurationProps {
  product: Product | null
  groups: ProductModifierGroup[]
  allergens: Allergen[]
  loading?: boolean
  onClose: () => void
  onAdd: (payload: Omit<AddOrderItemPayload, 'orderId' | 'accountId' | 'productId'>) => Promise<void>
}

function requiredDefaults(product: Product, groups: ProductModifierGroup[]): Record<string, string[]> {
  const defaults: Record<string, string[]> = {}
  for (const group of groups) {
    if ((product.modifierGroupIds ?? []).includes(group.id) && group.required && group.options[0]) {
      defaults[group.id] = [group.options[0].id]
    }
  }
  return defaults
}

export function ProductConfiguration({ product, groups, allergens, loading, onClose, onAdd }: ProductConfigurationProps) {
  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title={product?.name ?? 'Configurar plato'}
      size="lg"
    >
      {product ? (
        <ProductConfigurationFields
          key={product.id}
          product={product}
          groups={groups}
          allergens={allergens}
          loading={loading}
          onClose={onClose}
          onAdd={onAdd}
        />
      ) : null}
    </Modal>
  )
}

function ProductConfigurationFields({
  product,
  groups,
  allergens,
  loading,
  onClose,
  onAdd,
}: { product: Product } & Omit<ProductConfigurationProps, 'product'>) {
  const productGroups = useMemo(
    () => groups.filter((group) => (product.modifierGroupIds ?? []).includes(group.id)),
    [groups, product],
  )
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState('')
  const [selected, setSelected] = useState<Record<string, string[]>>(() => requiredDefaults(product, groups))
  const [allergenIds, setAllergenIds] = useState<string[]>([])
  const [acknowledged, setAcknowledged] = useState(false)

  const unitExtras = productGroups.reduce((total, group) => {
    const optionIds = selected[group.id] ?? []
    return (
      total +
      group.options.filter((option) => optionIds.includes(option.id)).reduce((sum, option) => sum + option.priceDelta, 0)
    )
  }, 0)
  const lineTotal = money((product.price + unitExtras) * quantity)
  const restrictionGroup = productGroups.find(isIngredientRestrictionGroup)

  return (
    <>
      <div className="tables-config">
        <div className="tables-config__hero">
          {product.imageUrl ? <img className="tables-config__image" src={product.imageUrl} alt="" /> : <div className="tables-config__image" />}
          <div>
            <p className="tables-product__price">{formatCurrency(product.price)}</p>
            <p className="tables-item__meta">
              {product.categoryName} · {product.kitchenAreaName}
            </p>
            <p>{product.description}</p>
          </div>
        </div>

        {productGroups.map((group) => (
          <section key={group.id}>
            <h3 className="tables-panel__title">
              {group.dishModifierName || group.name}
              {group.required ? ' *' : ''}
            </h3>
            <div className="tables-chips">
              {group.options.map((option) => {
                const active = (selected[group.id] ?? []).includes(option.id)
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`tables-chip${active ? ' tables-chip--active' : ''}`}
                    onClick={() => {
                      setSelected((current) => {
                        const previous = current[group.id] ?? []
                        if (group.selection === 'single') {
                          return { ...current, [group.id]: active ? [] : [option.id] }
                        }
                        return {
                          ...current,
                          [group.id]: active ? previous.filter((id) => id !== option.id) : [...previous, option.id],
                        }
                      })
                    }}
                  >
                    {option.name}
                    {option.priceDelta > 0 ? ` + ${formatCurrency(option.priceDelta)}` : ''}
                  </button>
                )
              })}
            </div>
          </section>
        ))}

        <section>
          <h3 className="tables-panel__title">Alergias / restricciones</h3>
          <div className="tables-chips">
            {allergens.map((allergen) => {
              const active = allergenIds.includes(allergen.id)
              return (
                <button
                  key={allergen.id}
                  type="button"
                  className={`tables-chip${active ? ' tables-chip--active' : ''}`}
                  onClick={() =>
                    setAllergenIds((current) =>
                      active ? current.filter((id) => id !== allergen.id) : [...current, allergen.id],
                    )
                  }
                >
                  {allergen.name}
                </button>
              )
            })}
          </div>
          <AllergenWarning product={product} allergens={allergens} declaredIds={allergenIds} />
          {allergenIds.some((id) => (product.allergenIds ?? []).includes(id)) ? (
            <div style={{ marginTop: '0.75rem' }}>
              <Checkbox
                label="Confirmo que el cliente fue informado de la alerta de alérgeno"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
              />
            </div>
          ) : null}
        </section>

        <Textarea label="Observación adicional" value={notes} onChange={(event) => setNotes(event.target.value)} />

        <div className="tables-qty">
          <span className="ds-input__label">Cantidad</span>
          <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Menos">
            −
          </button>
          <strong>{quantity}</strong>
          <button type="button" onClick={() => setQuantity((value) => value + 1)} aria-label="Más">
            +
          </button>
        </div>
      </div>
      <div className="ds-modal__footer" style={{ padding: '1rem 0 0', border: 'none' }}>
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          loading={loading}
          onClick={() => {
            const modifiers = productGroups
              .filter((group) => !isIngredientRestrictionGroup(group))
              .flatMap((group) => {
                const optionIds = selected[group.id] ?? []
                return group.options
                  .filter((option) => optionIds.includes(option.id))
                  .map((option) => ({
                    groupId: group.id,
                    groupName: group.name,
                    optionId: option.id,
                    optionName: option.name,
                    priceDelta: option.priceDelta,
                  }))
              })
            const removed = restrictionGroup
              ? restrictionGroup.options
                  .filter((option) => (selected[restrictionGroup.id] ?? []).includes(option.id))
                  .map((option) => option.name)
              : []
            void onAdd({
              quantity,
              modifiers,
              removedIngredients: removed,
              allergenIds,
              allergenAcknowledged: acknowledged,
              notes,
            })
          }}
        >
          Agregar al pedido · {formatCurrency(lineTotal)}
        </Button>
      </div>
    </>
  )
}
