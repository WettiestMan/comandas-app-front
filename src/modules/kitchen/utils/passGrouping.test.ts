import { describe, expect, it } from 'vitest'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { deriveKitchenQuantities } from '@/modules/kitchen/utils/kitchenQuantities'
import { buildPassTables, passItemDeliveryAction, passItemLines, passProgressLabel, summarizePassOrder } from '@/modules/kitchen/utils/passGrouping'

function item(partial: Partial<KitchenItem> & Pick<KitchenItem, 'id' | 'orderId' | 'serviceMode'>): KitchenItem {
  const quantity = partial.quantity ?? 1
  const preparedQty = partial.preparedQty ?? 0
  const releasedQty = partial.releasedQty ?? 0
  const servedQty = partial.servedQty ?? 0
  const startedQty = partial.startedQty ?? preparedQty
  return {
    orderNumber: '11',
    tableId: 't2',
    tableName: 'Mesa M-02',
    tableSessionId: 's2',
    accountId: 'a',
    accountLabel: 'Cuenta General',
    waiterName: 'Eduardo',
    dinerCount: 2,
    product: { id: 'p', name: 'Causa' },
    kitchenVersion: 0,
    batchId: partial.orderId,
    batchLabel: 'Tanda #11',
    kitchenArea: { id: 'cold', name: 'Cocina Fría', slug: 'cocina-fria', color: 'blue' },
    serviceCourse: 'STARTER',
    status: 'IN_PREPARATION',
    statusLabel: 'En preparación',
    preparationTimeMinutes: 10,
    warningPercent: 70,
    delayPercent: 100,
    sentAt: '2026-09-19T17:30:00.000Z',
    preparationStartedAt: null,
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
      preparationStartedAt: null,
    }),
    ...partial,
  }
}

describe('passGrouping', () => {
  it('blocks joint delivery until every unit of the order is prepared', () => {
    const order = summarizePassOrder([
      item({ id: '1', orderId: '11', serviceMode: 'COORDINATED', quantity: 2, startedQty: 2, preparedQty: 2 }),
      item({ id: '2', orderId: '11', serviceMode: 'COORDINATED', product: { id: 'd', name: 'Limonada' }, quantity: 1, startedQty: 1, preparedQty: 0 }),
    ])
    expect(order.canConfirmJoint).toBe(false)
    expect(order.preparedQty).toBe(2)
    expect(order.quantity).toBe(3)
    expect(passProgressLabel(order)).toBe('En preparación · 2/3 preparadas')
    expect(order.items[0]).toBeDefined();
    expect(passItemLines(order.items[0]!, order)[0]?.text).toContain('Esperando al resto')
  })

  it('enables joint confirm when the whole order is prepared', () => {
    const order = summarizePassOrder([
      item({ id: '1', orderId: '11', serviceMode: 'COORDINATED', quantity: 2, startedQty: 2, preparedQty: 2 }),
      item({ id: '2', orderId: '11', serviceMode: 'COORDINATED', quantity: 1, startedQty: 1, preparedQty: 1 }),
    ])
    expect(order.canConfirmJoint).toBe(true)
    expect(order.jointQuantity).toBe(3)
    expect(passProgressLabel(order)).toBe('Lista para entregar · 3/3 preparadas')
  })

  it('keeps independent orders of the same table in the active list', () => {
    const tables = buildPassTables(
      [
        item({ id: '1', orderId: '11', serviceMode: 'COORDINATED', quantity: 1, startedQty: 1, preparedQty: 1 }),
        item({ id: '2', orderId: '12', serviceMode: 'AS_READY', quantity: 2, startedQty: 1, preparedQty: 1, releasedQty: 1 }),
      ],
      'active',
    )
    expect(tables).toHaveLength(1)
    expect(tables[0]!.activeOrderCount).toBe(2)
    expect(tables[0]!.orders.map((row) => row.serviceMode)).toEqual(['COORDINATED', 'AS_READY'])
    expect(tables[0]!.orders[1]).toBeDefined()
    expect(tables[0]!.orders[1]!.toServeQty).toBe(1)
  })

  it('does not wait for kitchen when every unit of the line is already delivered', () => {
    const delivered = item({
      id: '1',
      orderId: '11',
      serviceMode: 'AS_READY',
      quantity: 1,
      startedQty: 1,
      preparedQty: 1,
      releasedQty: 1,
      servedQty: 1,
      status: 'SERVED',
    })
    const waiting = item({
      id: '2',
      orderId: '11',
      serviceMode: 'AS_READY',
      quantity: 1,
      startedQty: 1,
      preparedQty: 0,
    })
    const partial = item({
      id: '3',
      orderId: '11',
      serviceMode: 'AS_READY',
      quantity: 2,
      startedQty: 2,
      preparedQty: 1,
      releasedQty: 1,
      servedQty: 1,
    })
    expect(passItemDeliveryAction(delivered)).toBe('done')
    expect(passItemDeliveryAction(waiting)).toBe('waiting')
    expect(passItemDeliveryAction(partial)).toBe('waiting')
    expect(
      passItemDeliveryAction(
        item({
          id: '4',
          orderId: '11',
          serviceMode: 'AS_READY',
          quantity: 1,
          startedQty: 1,
          preparedQty: 1,
          releasedQty: 1,
        }),
      ),
    ).toBe('serve')
  })
})
