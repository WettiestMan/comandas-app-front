import { useMemo, useState } from 'react'
import { Button, Checkbox, Textarea } from '@/design-system'
import { AllergenWarning } from '@/modules/tables/components/AllergenWarning/AllergenWarning'
import { isIngredientRestrictionGroup } from '@/modules/tables/constants/catalog'
import type { AddOrderItemPayload, Allergen, OrderItem, Product, ProductModifierGroup } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { money } from '@/modules/tables/utils/formatters'

interface ProductConfigurationProps {
  product: Product
  item?: OrderItem | null
  groups: ProductModifierGroup[]
  allergens: Allergen[]
  loading?: boolean
  onClose: () => void
  onSubmit: (payload: Omit<AddOrderItemPayload, 'orderId' | 'accountId' | 'productId'>) => Promise<void>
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

function selectedFromItem(item: OrderItem, groups: ProductModifierGroup[]): Record<string, string[]> {
  const selected: Record<string, string[]> = {}
  for (const group of groups) {
    if (isIngredientRestrictionGroup(group)) {
      selected[group.id] = group.options.filter((option) => item.removedIngredients.includes(option.name)).map((option) => option.id)
    } else {
      selected[group.id] = item.modifiers.filter((modifier) => modifier.groupId === group.id).map((modifier) => modifier.optionId)
    }
  }
  return selected
}

export function ProductConfiguration({
  product,
  item,
  groups,
  allergens,
  loading,
  onClose,
  onSubmit,
}: ProductConfigurationProps) {
  const productGroups = useMemo(
    () => groups.filter((group) => (product.modifierGroupIds ?? []).includes(group.id)),
    [groups, product],
  )
  const [quantity, setQuantity] = useState(item?.quantity ?? 1)
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [selected, setSelected] = useState<Record<string, string[]>>(() =>
    item ? selectedFromItem(item, productGroups) : requiredDefaults(product, groups),
  )
  const [allergenIds, setAllergenIds] = useState<string[]>(item?.allergenIds ?? [])
  const [acknowledged, setAcknowledged] = useState(item?.allergenAcknowledged ?? false)

  const unitExtras = productGroups.reduce((total, group) => {
    const optionIds = selected[group.id] ?? []
    return (
      total +
      group.options.filter((option) => optionIds.includes(option.id)).reduce((sum, option) => sum + option.priceDelta, 0)
    )
  }, 0)
  const lineTotal = money((product.price + unitExtras) * quantity)
  const restrictionGroup = productGroups.find(isIngredientRestrictionGroup)
  const missingRequired = productGroups.some(
    (group) => !isIngredientRestrictionGroup(group) && group.required && (selected[group.id]?.length ?? 0) < 1,
  )
  const needsAck = allergenIds.some((id) => (product.allergenIds ?? []).includes(id)) && !acknowledged

  function toggleOption(group: ProductModifierGroup, optionId: string) {
    setSelected((current) => {
      const previous = current[group.id] ?? []
      const active = previous.includes(optionId)
      if (group.selection === 'single') {
        return { ...current, [group.id]: active ? [] : [optionId] }
      }
      if (!active && group.maxSelect && previous.length >= group.maxSelect) {
        return current
      }
      return {
        ...current,
        [group.id]: active ? previous.filter((id) => id !== optionId) : [...previous, optionId],
      }
    })
  }

  return (
    <article className="tables-panel tables-config-panel">
      <div className="tables-config-panel__nav">
        <p className="tables-config-panel__kicker">Personalizar producto</p>
        <button type="button" className="tables-link-back" onClick={onClose}>
          Volver al catálogo
        </button>
      </div>
      <header className="tables-config-panel__header">
        <div>
          <h2 className="tables-config-panel__title">{product.name}</h2>
          <p className="tables-item__meta">{product.kitchenAreaName}</p>
        </div>
        <p className="tables-product__price">{formatCurrency(product.price)} por unidad</p>
      </header>
      {product.description ? <p className="tables-config-panel__description">{product.description}</p> : null}

      <div className="tables-config">
        {productGroups.map((group) => (
          <section key={group.id}>
            <h3 className="tables-panel__title">
              {isIngredientRestrictionGroup(group) ? 'Preferencias' : group.dishModifierName || group.name}
              {group.required ? ' *' : ''}
            </h3>
            <div className="tables-chips">
              {group.options.map((option) => {
                const active = (selected[group.id] ?? []).includes(option.id)
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`tables-checkchip${active ? ' tables-checkchip--active' : ''}`}
                    onClick={() => toggleOption(group, option.id)}
                  >
                    <span className="tables-checkchip__box" aria-hidden>
                      {active ? '✓' : ''}
                    </span>
                    {option.name}
                    {option.priceDelta > 0 ? ` + ${formatCurrency(option.priceDelta)}` : ''}
                  </button>
                )
              })}
            </div>
          </section>
        ))}

        <section>
          <h3 className="tables-panel__title">Alergias declaradas por el cliente</h3>
          <div className="tables-chips">
            {allergens.map((allergen) => {
              const active = allergenIds.includes(allergen.id)
              return (
                <button
                  key={allergen.id}
                  type="button"
                  className={`tables-checkchip${active ? ' tables-checkchip--active' : ''}`}
                  onClick={() =>
                    setAllergenIds((current) =>
                      active ? current.filter((id) => id !== allergen.id) : [...current, allergen.id],
                    )
                  }
                >
                  <span className="tables-checkchip__box" aria-hidden>
                    {active ? '✓' : ''}
                  </span>
                  {allergen.name}
                </button>
              )
            })}
          </div>
          <p className="tables-item__meta">Se comunicarán a cocina para validar la preparación.</p>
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

        <Textarea
          label="Indicaciones para cocina"
          placeholder="Ej.: salsa aparte"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />

        <div className="tables-config-qty">
          <span className="ds-input__label">Cantidad</span>
          <div className="tables-qty">
            <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Menos">
              −
            </button>
            <strong>{quantity}</strong>
            <button type="button" onClick={() => setQuantity((value) => value + 1)} aria-label="Más">
              +
            </button>
          </div>
        </div>
        <p className="tables-item__meta">
          Las indicaciones aplican a todas estas unidades. Para unidades con otra preparación, agrega una línea distinta.
        </p>
      </div>

      <Button
        size="lg"
        loading={loading}
        disabled={missingRequired || needsAck}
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
          void onSubmit({
            quantity,
            modifiers,
            removedIngredients: removed,
            allergenIds,
            allergenAcknowledged: acknowledged,
            notes,
          })
        }}
      >
        {item ? `Guardar cambios · ${formatCurrency(lineTotal)}` : `Agregar al pedido · ${formatCurrency(lineTotal)}`}
      </Button>
    </article>
  )
}
