export const ROUTES = {
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  tables: '/tables',
  orders: '/orders',
  kitchen: '/kitchen',
  inventory: '/inventory',
  products: '/products',
  recipes: '/recipes',
  cashRegister: '/cash-register',
  sales: '/sales',
  reports: '/reports',
  users: '/users',
  settings: '/settings',
  forbidden: '/403',
  notFound: '*',
} as const

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES]
