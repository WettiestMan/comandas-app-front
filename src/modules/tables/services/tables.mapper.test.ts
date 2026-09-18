import { describe, expect, it } from 'vitest'
import { formatTime } from '@/utils/formatTime'
import { mapServiceSnapshot } from '@/modules/tables/services/tables.mapper'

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
