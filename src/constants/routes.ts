export const ROUTES = {
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  tables: '/tables',
  tableService: '/tables/:tableId',
  tableCatalog: '/tables/:tableId/order',
  tableConfirm: '/tables/:tableId/order/confirm',
  tableSplit: '/tables/:tableId/split',
  tablePayment: '/tables/:tableId/pay',
  orders: '/orders',
  kitchen: '/kitchen',
  kitchenPass: '/kitchen/pass',
  kitchenCoordination: '/kitchen/coordination',
  kitchenDispatch: '/kitchen/dispatch',
  inventory: '/inventory',
  products: '/products',
  recipes: '/recipes',
  cash: '/cash',
  sales: '/sales',
  reports: '/reports',
  users: '/users',
  settings: '/settings',
  settingsRestaurant: '/settings/restaurant',
  settingsTables: '/settings/tables',
  settingsKitchen: '/settings/kitchen',
  settingsDishes: '/settings/dishes',
  settingsSupplies: '/settings/supplies',
  settingsPayments: '/settings/payments',
  settingsReasons: '/settings/reasons',
  settingsOrderStatuses: '/settings/order-statuses',
  settingsUsers: '/settings/users',
  settingsRoles: '/settings/roles',
  settingsPermissions: '/settings/permissions',
  forbidden: '/403',
  notFound: '*',
} as const

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES]

export function tableServicePath(tableId: string): string {
  return `/tables/${tableId}`
}

export function tableCatalogPath(tableId: string): string {
  return `/tables/${tableId}/order`
}

export function tableConfirmPath(tableId: string): string {
  return `/tables/${tableId}/order/confirm`
}

export function tableSplitPath(tableId: string): string {
  return `/tables/${tableId}/split`
}

export function tablePaymentPath(tableId: string): string {
  return `/tables/${tableId}/pay`
}

export function inventoryPath(
  view?: 'stock' | 'kardex' | 'wastes',
  ingredientId?: string,
  extras?: { level?: string },
): string {
  const params = new URLSearchParams()
  if (view) params.set('view', view)
  if (ingredientId) params.set('ingredient', ingredientId)
  if (extras?.level) params.set('level', extras.level)
  const query = params.toString()
  return query ? `/inventory?${query}` : '/inventory'
}
