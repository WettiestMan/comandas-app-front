import { describe, expect, it, vi } from 'vitest'
import { compactParams, defaultReportFilters, filtersFromSearch, filtersToQuery, filtersToSearch, todayInTimeZone } from '@/modules/reports/utils/reportFilters'

describe('reportFilters', () => {
  it('serializes comparison as 1/0 so Laravel boolean validation accepts it', () => {
    expect(filtersToQuery({ ...defaultReportFilters(), compare: true }).compare).toBe(1)
    expect(filtersToQuery({ ...defaultReportFilters(), compare: false }).compare).toBe(0)
  })

  it('keeps dashboard extras when writing the search string', () => {
    const params = filtersToSearch(defaultReportFilters(), { view: 'sales', bucket: '2026-09-21 16:00' })
    expect(params.get('view')).toBe('sales')
    expect(params.get('bucket')).toBe('2026-09-21 16:00')
    expect(params.get('compare')).toBe('1')
  })

  it('reads payment scope and compare from the URL', () => {
    const filters = filtersFromSearch(new URLSearchParams('preset=yesterday&compare=0&paymentScope=received_in_period'))
    expect(filters.preset).toBe('yesterday')
    expect(filters.compare).toBe(false)
    expect(filters.paymentScope).toBe('received_in_period')
  })

  it('uses the business timezone instead of UTC for custom dates', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-22T03:00:00.000Z'))
    expect(todayInTimeZone('America/Lima')).toBe('2026-09-21')
    expect(defaultReportFilters().from).toBe('2026-09-21')
    vi.useRealTimers()
  })

  it('omits empty extra query values', () => {
    expect(compactParams({ page: 1, search: '', origin: 'STOCK', area_id: undefined })).toEqual({
      page: 1,
      origin: 'STOCK',
    })
  })
})
