import { env } from '@/config/env'

export const appConfig = {
  appName: 'RestoManager',
  tagline: 'Control Total',
  description: 'Plataforma de Control de Restaurante',
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
  apiUrl: env.apiUrl,
  wsUrl: env.wsUrl,
} as const
