import { appConfig } from '@/config/app.config'

export function formatDate(
  value: Date | string | number | null | undefined,
  locale = appConfig.defaultLocale,
): string {
  if (value === null || value === undefined || value === '') {
    return '—'
  }
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date)
}
