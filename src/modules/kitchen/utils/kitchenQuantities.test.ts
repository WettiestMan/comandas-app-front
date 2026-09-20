import { describe, expect, it } from 'vitest'
import { countKitchenUnits, deriveKitchenQuantities, itemMatchesPrepTab } from '@/modules/kitchen/utils/kitchenQuantities'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'

function qty(partial: Partial<KitchenItem>): KitchenItem {
  const quantity = partial.quantity ?? 2
  const startedQty = partial.startedQty ?? 0
  const preparedQty = partial.preparedQty ?? 0
  const releasedQty = partial.releasedQty ?? 0
  const servedQty = partial.servedQty ?? 0
  return {
    id: '1',
    orderId: 'o',
    orderNumber: '1',
    tableId: 't',
    tableName: 'M-01',
    tableSessionId: 's',
    accountId: 'a',
    accountLabel: 'General',
    waiterName: 'Ana',
    dinerCount: 2,
    product: { id: 'p', name: 'Causa' },
    quantity,
    preparedQty,
    releasedQty,
    servedQty,
    ...deriveKitchenQuantities({
      quantity,
      startedQty,
      preparedQty,
      releasedQty,
      servedQty,
      preparationStartedAt: partial.preparationStartedAt ?? null,
    }),
    kitchenVersion: 0,
    batchId: 'o',
    batchLabel: 'Tanda #1',
    kitchenArea: { id: 'cold', name: 'Cocina Fría', slug: 'cocina-fria', color: 'blue' },
    serviceCourse: 'STARTER',
    serviceMode: 'AS_READY',
    status: 'IN_PREPARATION',
    statusLabel: 'En preparación',
    preparationTimeMinutes: 10,
    warningPercent: 70,
    delayPercent: 100,
    sentAt: new Date().toISOString(),
    preparationStartedAt: partial.preparationStartedAt ?? null,
    readyAt: null,
    readyToServeAt: null,
    servedAt: null,
    cancelledAt: null,
    rejectedAt: null,
    modifiers: [],
    allergens: [],
    removedIngredients: [],
    notes: null,
    cancellationReasonName: null,
    rejectionReasonName: null,
    servedByName: null,
    ...partial,
  }
}

describe('kitchenQuantities', () => {
  it('splits pending, preparing and available units on the same line', () => {
    const item = qty({ startedQty: 1, preparedQty: 0, quantity: 2 })
    expect(item.pendingQty).toBe(1)
    expect(item.preparingQty).toBe(1)
    expect(item.availableQty).toBe(0)
    expect(itemMatchesPrepTab(item, 'PENDING')).toBe(true)
    expect(itemMatchesPrepTab(item, 'IN_PREPARATION')).toBe(true)
    expect(itemMatchesPrepTab(item, 'READY')).toBe(false)
  })

  it('keeps accumulated progress after a serve', () => {
    const item = qty({ startedQty: 2, preparedQty: 2, releasedQty: 2, servedQty: 1, quantity: 2 })
    expect(item.availableQty).toBe(1)
    expect(item.preparedQty).toBe(2)
    expect(countKitchenUnits([item])).toEqual({ pending: 0, preparing: 0, ready: 1, served: 1 })
  })
})
