import { appConfig } from '@/config/app.config'

export function formatTime(
  value: Date | string | number,
  locale = appConfig.defaultLocale,
): string {
  const date = value instanceof Date ? value : new Date(value)

  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
