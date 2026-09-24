import { describe, expect, it } from 'vitest'
import type { AccountItemAllocation, Order, OrderItem } from '@/modules/tables/types'
import {
  accountAssignedLines,
  itemAccountLabel,
  movableQuantity,
  moveAmountForQuantity,
} from '@/modules/tables/utils/accountLines'

function item(partial: Partial<OrderItem>): OrderItem {
  return {
    id: 'itm-1',
    orderId: 'ord-1',
    accountId: 'acc-1',
    productId: 'p-1',
    productName: 'Limonada Natural Fría (1 Litro)',
    productImageUrl: null,
    kitchenAreaId: 'bar',
    kitchenAreaName: 'Barra',
    kitchenAreaColor: 'blue',
    unitPrice: 18,
    quantity: 2,
    lineTotal: 36,
    modifiers: [],
    removedIngredients: [],
    allergenIds: [],
    allergenWarning: false,
    allergenAcknowledged: false,
    notes: '',
    status: 'SERVED',
    sentAt: null,
    startedAt: null,
    readyAt: null,
    servedAt: null,
    cancelledAt: null,
    cancellationReasonId: null,
    cancellationReasonName: null,
    cancellationNote: null,
    startedQty: 2,
    preparedQty: 2,
    releasedQty: 2,
    servedQty: 2,
    toPrepareQty: 0,
    toReleaseQty: 0,
    toServeQty: 0,
    serviceMode: 'AS_READY',
    serviceCourse: null,
    ...partial,
  }
}

function order(items: OrderItem[]): Order {
  return {
    id: 'ord-1',
    number: 1,
    sessionId: 'ses-1',
    tableId: 'tbl-1',
    status: 'COMPLETED',
    notes: '',
    serviceMode: null,
    createdAt: '2026-09-20T00:00:00-05:00',
    sentAt: '2026-09-20T00:00:00-05:00',
    items,
  }
}

describe('accountLines', () => {
  it('does not show a product on a new account until an allocation exists', () => {
    const dish = item({ accountId: 'acc-1' })
    const allocations: AccountItemAllocation[] = [
      { id: 'alc-1', accountId: 'acc-1', orderItemId: 'itm-1', quantity: 2, amount: 36 },
    ]
    expect(accountAssignedLines('acc-2', [order([dish])], allocations)).toEqual([])
    expect(accountAssignedLines('acc-1', [order([dish])], allocations)[0]?.quantity).toBe(2)
  })

  it('reflects a partial move on both accounts', () => {
    const dish = item({ accountId: 'acc-1' })
    const allocations: AccountItemAllocation[] = [
      { id: 'alc-1', accountId: 'acc-1', orderItemId: 'itm-1', quantity: 1, amount: 18 },
      { id: 'alc-2', accountId: 'acc-2', orderItemId: 'itm-1', quantity: 1, amount: 18 },
    ]
    expect(accountAssignedLines('acc-2', [order([dish])], allocations)).toEqual([
      { id: 'alc-2:itm-1', name: dish.productName, quantity: 1, amount: 18 },
    ])
    expect(movableQuantity(dish, allocations)).toBe(1)
    expect(moveAmountForQuantity(dish, allocations, 1)).toBe(18)
    expect(itemAccountLabel(dish, [
      { id: 'acc-1', name: 'Cuenta General' } as never,
      { id: 'acc-2', name: 'Cuenta 2' } as never,
    ], allocations)).toContain('Cuenta 2')
  })
})
