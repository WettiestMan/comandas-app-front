import { describe, expect, it } from 'vitest'
import type { Order, OrderItem } from '@/modules/tables/types'
import {
  formatItemUnitStatus,
  getItemUnitParts,
  isPartialItemDelivery,
  orderDeliveryLabel,
} from '@/modules/tables/utils/itemUnitStatus'

function item(partial: Partial<OrderItem>): OrderItem {
  return {
    id: 'itm-1',
    orderId: 'ord-1',
    accountId: 'acc-1',
    productId: 'p-1',
    productName: 'Ají de gallina',
    productImageUrl: null,
    kitchenAreaId: 'hot',
    kitchenAreaName: 'Cocina Caliente',
    kitchenAreaColor: 'red',
    unitPrice: 20,
    quantity: 2,
    lineTotal: 40,
    modifiers: [],
    removedIngredients: [],
    allergenIds: [],
    allergenWarning: false,
    allergenAcknowledged: false,
    notes: '',
    status: 'PENDING',
    sentAt: '2026-09-19T20:00:00-05:00',
    startedAt: null,
    readyAt: null,
    servedAt: null,
    cancelledAt: null,
    cancellationReasonId: null,
    cancellationReasonName: null,
    cancellationNote: null,
    startedQty: 0,
    preparedQty: 0,
    releasedQty: 0,
    servedQty: 0,
    toPrepareQty: 2,
    toReleaseQty: 0,
    toServeQty: 0,
    serviceMode: 'AS_READY',
    serviceCourse: null,
    ...partial,
  }
}

function order(items: OrderItem[], status: Order['status'] = 'SENT'): Order {
  return {
    id: 'ord-1',
    number: 15,
    sessionId: 'ses-1',
    tableId: 'tbl-1',
    status,
    notes: '',
    serviceMode: null,
    createdAt: '2026-09-19T20:00:00-05:00',
    sentAt: '2026-09-19T20:00:00-05:00',
    items,
  }
}

describe('itemUnitStatus', () => {
  it('keeps a draft line as pending send', () => {
    const draft = item({ status: 'DRAFT', sentAt: null })
    expect(formatItemUnitStatus(draft)).toBe('Pendiente de envío')
    expect(getItemUnitParts(draft)).toEqual([
      { key: 'pending_send', qty: 2, label: 'pendientes de envío' },
    ])
  })

  it('splits mixed units instead of a single line status', () => {
    const mixed = item({
      startedQty: 2,
      preparedQty: 1,
      releasedQty: 1,
      servedQty: 1,
      startedAt: '2026-09-19T20:05:00-05:00',
    })
    expect(formatItemUnitStatus(mixed)).toBe('1 entregada · 1 en preparación')
    expect(isPartialItemDelivery(mixed)).toBe(true)
  })

  it('uses ready vs prepared according to released quantities', () => {
    const ready = item({
      startedQty: 2,
      preparedQty: 2,
      releasedQty: 1,
      servedQty: 0,
    })
    expect(formatItemUnitStatus(ready)).toBe('1 lista para entregar · 1 preparada')
  })

  it('marks a fully served command as completed', () => {
    const served = item({
      status: 'SERVED',
      startedQty: 2,
      preparedQty: 2,
      releasedQty: 2,
      servedQty: 2,
    })
    expect(formatItemUnitStatus(served)).toBe('Entregado')
    expect(orderDeliveryLabel(order([served]))).toBe('Entrega completada')
  })
})
