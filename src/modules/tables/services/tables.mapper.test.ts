import { describe, expect, it } from 'vitest'
import { formatTime } from '@/utils/formatTime'
import { mapCatalog, mapOrder, mapServiceSnapshot } from '@/modules/tables/services/tables.mapper'

describe('formatTime', () => {
  it('returns a dash for empty or invalid values instead of throwing', () => {
    expect(formatTime(undefined)).toBe('—')
    expect(formatTime(null)).toBe('—')
    expect(formatTime('')).toBe('—')
    expect(formatTime('not-a-date')).toBe('—')
  })

  it('formats a valid ISO timestamp', () => {
    expect(formatTime('2026-09-16T20:10:00-05:00')).toMatch(/\d{2}:\d{2}/)
  })
})

describe('mapServiceSnapshot', () => {
  it('maps Laravel snake_case session timestamps to camelCase', () => {
    const snapshot = mapServiceSnapshot({
      table: {
        id: 'tbl-1',
        code: 'M-01',
        name: 'M-01',
        capacity: 4,
        status: 'OCCUPIED',
        is_active: true,
        occupied_since: '2026-09-16T20:10:00-05:00',
        diner_count: 2,
        waiter_name: 'Juan Pérez',
        current_session_id: 'ses-01',
        pending_balance: 10,
      },
      session: {
        id: 'ses-01',
        table_id: 'tbl-1',
        waiter_id: 'waiter-1',
        waiter_name: 'Juan Pérez',
        diner_count: 2,
        notes: '',
        opened_at: '2026-09-16T20:10:00-05:00',
        closed_at: null,
        status: 'OPEN',
        command_count: 1,
        consumed_total: 10,
        service_mode: 'COORDINATED',
      },
      diners: [],
      accounts: [],
      allocations: [],
      orders: [],
      payments: [],
      tax_percent: 18,
      include_tax_in_prices: true,
      service_charge_percent: 0,
    })

    expect(snapshot.session?.openedAt).toBe('2026-09-16T20:10:00-05:00')
    expect(snapshot.table.occupiedSince).toBe('2026-09-16T20:10:00-05:00')
    expect(snapshot.session?.serviceMode).toBe('COORDINATED')
    expect(formatTime(snapshot.session?.openedAt)).toMatch(/\d{2}:\d{2}/)
  })
})

describe('mapCatalog', () => {
  it('maps Laravel snake_case catalog fields used when adding a dish', () => {
    const catalog = mapCatalog({
      products: [
        {
          id: '12',
          name: 'Lomo Saltado',
          description: 'Lomo',
          price: 38,
          category_id: '3',
          category_name: 'Fondos',
          kitchen_area_id: '1',
          kitchen_area_name: 'Cocina Caliente',
          kitchen_area_color: 'red',
          image_url: null,
          available: true,
          time_minutes: 15,
          allergen_ids: ['2'],
          modifier_group_ids: ['4'],
        },
      ],
      categories: [{ id: '3', name: 'Fondos', short_name: 'Fondos' }],
      modifier_groups: [
        {
          id: '4',
          name: 'Término',
          dish_modifier_name: 'Término de Cocción',
          selection: 'single',
          required: true,
          options: [{ id: '9', name: '3/4', price_delta: 0 }],
        },
      ],
      allergens: [{ id: '2', code: 'SOY', name: 'Soya', contains_label: 'salsa de soya' }],
      kitchen_areas: [{ id: '1', name: 'Cocina Caliente', color: 'red', target_time_minutes: 15 }],
    })

    expect(catalog.products[0]?.modifierGroupIds).toEqual(['4'])
    expect(catalog.products[0]?.allergenIds).toEqual(['2'])
    expect(catalog.products[0]?.categoryId).toBe('3')
    expect(catalog.modifierGroups[0]?.options[0]?.priceDelta).toBe(0)
    expect(catalog.products[0]?.modifierGroupIds.length).toBeGreaterThan(0)
  })

  it('maps modifier options from a modifiers key when options is missing', () => {
    const catalog = mapCatalog({
      products: [],
      categories: [],
      modifier_groups: [
        {
          id: '4',
          name: 'Término',
          dish_modifier_name: 'Término de Cocción',
          selection: 'single',
          required: true,
          modifiers: [{ id: '9', name: '3/4', price_adjustment: 0 }],
        },
      ],
      allergens: [],
      kitchen_areas: [],
    })

    expect(catalog.modifierGroups[0]?.dishModifierName).toBe('Término de Cocción')
    expect(catalog.modifierGroups[0]?.options).toEqual([{ id: '9', name: '3/4', priceDelta: 0 }])
  })
})

describe('mapOrder', () => {
  it('treats a DRAFT order with sent kitchen items as SENT', () => {
    const order = mapOrder({
      id: '2',
      number: 2,
      session_id: 'ses-1',
      table_id: '1',
      status: 'DRAFT',
      notes: '',
      created_at: '2026-09-17T22:32:00-05:00',
      sent_at: '2026-09-17T22:32:00-05:00',
      items: [
        {
          id: 'item-2',
          order_id: '2',
          account_id: 'acc-1',
          product_id: '12',
          product_name: 'Causa Limeña de Pollo',
          status: 'PENDING',
          quantity: 1,
          unit_price: 24,
          line_total: 24,
        },
      ],
    })

    expect(order.status).toBe('SENT')
    expect(order.items[0]?.status).toBe('PENDING')
  })
})
