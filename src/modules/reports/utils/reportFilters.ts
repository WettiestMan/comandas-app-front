import type { ReportFilters, ReportPreset } from '@/modules/reports/types/reports.types'

export function todayInTimeZone(timeZone = 'America/Lima'): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function defaultReportFilters(): ReportFilters {
  const iso = todayInTimeZone()
  return {
    preset: 'today',
    from: iso,
    to: iso,
    compare: true,
    paymentScope: 'selected_sales',
  }
}

export function filtersFromSearch(params: URLSearchParams): ReportFilters {
  const defaults = defaultReportFilters()
  const preset = (params.get('preset') ?? defaults.preset) as ReportPreset
  const allowed: ReportPreset[] = ['today', 'yesterday', 'last_7_days', 'this_month', 'custom']
  return {
    preset: allowed.includes(preset) ? preset : 'today',
    from: params.get('from') ?? defaults.from,
    to: params.get('to') ?? defaults.to,
    compare: params.get('compare') !== '0',
    paymentScope: params.get('paymentScope') === 'received_in_period' ? 'received_in_period' : 'selected_sales',
  }
}

export function filtersToSearch(filters: ReportFilters, extra?: Record<string, string | null | undefined>): URLSearchParams {
  const params = new URLSearchParams()
  params.set('preset', filters.preset)
  if (filters.preset === 'custom') {
    params.set('from', filters.from)
    params.set('to', filters.to)
  }
  params.set('compare', filters.compare ? '1' : '0')
  if (filters.paymentScope === 'received_in_period') params.set('paymentScope', filters.paymentScope)
  Object.entries(extra ?? {}).forEach(([key, value]) => {
    if (value) params.set(key, value)
  })
  return params
}

export function compactParams(
  values: Record<string, string | number | boolean | null | undefined>,
): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== '' && value !== null && value !== undefined),
  ) as Record<string, string | number | boolean>
}

export function filtersToQuery(filters: ReportFilters): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {
    preset: filters.preset,
    compare: filters.compare ? 1 : 0,
    payment_scope: filters.paymentScope,
  }
  if (filters.preset === 'custom') {
    query.from = filters.from
    query.to = filters.to
  }
  return query
}
