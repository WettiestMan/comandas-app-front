import { appConfig } from '@/config/app.config'

export function formatCurrency(
  amount: number,
  locale = appConfig.defaultLocale,
  currency = appConfig.defaultCurrency,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount)
}
