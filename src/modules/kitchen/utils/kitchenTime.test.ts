import { describe, expect, it } from 'vitest'
import { formatClock, semaphoreTone, stationElapsedMs } from '@/modules/kitchen/utils/kitchenTime'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'

function item(partial: Partial<KitchenItem>): KitchenItem {
  return {
    id: 'itm',
    orderId: 'ord',
    orderNumber: '1',
    tableId: 't',
    tableName: 'M-01',
    tableSessionId: 's',
    accountId: 'a',
    accountLabel: 'Cuenta General',
    waiterName: 'Juan',
    dinerCount: 2,
    product: { id: 'p', name: 'Lomo' },
    quantity: 1,
    kitchenArea: { id: 'hot', name: 'Cocina Caliente', slug: 'cocina-caliente', color: 'red' },
    serviceCourse: 'MAIN',
    serviceMode: 'AS_READY',
    status: 'IN_PREPARATION',
    preparationTimeMinutes: 10,
    warningPercent: 70,
    delayPercent: 100,
    sentAt: new Date(0).toISOString(),
    preparationStartedAt: new Date(0).toISOString(),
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
    ...partial,
  }
}

describe('kitchenTime', () => {
  it('formats clocks as MM:SS', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(125)).toBe('02:05')
  })

  it('uses a shared semaphore: normal, warning, delayed', () => {
    const started = Date.parse('2026-09-16T20:00:00-05:00')
    const base = item({ preparationStartedAt: new Date(started).toISOString(), preparationTimeMinutes: 10 })
    expect(semaphoreTone(base, started + 6 * 60_000)).toBe('NORMAL')
    expect(semaphoreTone(base, started + 8 * 60_000)).toBe('WARNING')
    expect(semaphoreTone(base, started + 11 * 60_000)).toBe('DELAYED')
  })

  it('ignores epoch timestamps when computing station elapsed time', () => {
    const now = Date.parse('2026-09-17T22:00:00-05:00')
    const bogus = item({ sentAt: new Date(0).toISOString() })
    const recent = item({ sentAt: new Date(now - 90_000).toISOString() })
    expect(stationElapsedMs([bogus], now)).toBe(0)
    expect(stationElapsedMs([recent], now)).toBe(90_000)
  })
})
