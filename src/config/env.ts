/**
 * Centralized environment access.
 * Prefer this module over reading import.meta.env across the app.
 */
const apiUrl = import.meta.env.VITE_API_URL
const wsUrl = import.meta.env.VITE_WS_URL
const useMocks = import.meta.env.VITE_USE_MOCKS

export const env = {
  apiUrl: typeof apiUrl === 'string' && apiUrl.length > 0
    ? apiUrl
    : 'http://localhost:8080/api',
  wsUrl: typeof wsUrl === 'string' && wsUrl.length > 0
    ? wsUrl
    : 'ws://localhost:8080/ws',
  // Laravel doesn't exist yet, so read-only screens (e.g. dashboard) fall back to
  // mock data by default. Set VITE_USE_MOCKS=false once the real endpoint is ready.
  useMocks: useMocks !== 'false',
  // KDS Laravel routes are not in the API yet. Keep kitchen mocks on unless
  // VITE_KITCHEN_USE_MOCKS=false (even when the rest of the app talks to Laravel).
  kitchenUseMocks: useMocks !== 'false' || import.meta.env.VITE_KITCHEN_USE_MOCKS !== 'false',
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const
