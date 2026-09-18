import { appConfig } from '@/config/app.config'

function toValidDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const date = value instanceof Date ? value : new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}

export function formatTime(
  value: Date | string | number | null | undefined,
  locale = appConfig.defaultLocale,
): string {
  const date = toValidDate(value)
  if (!date) {
    return '—'
  }

  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
