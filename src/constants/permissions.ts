/**
 * Granular permission codes, as returned by Laravel (`permissions: string[]`).
 * Prefer these over role names for gating UI — a role is just a bundle of permissions.
 */
export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard.view',

  TABLES_VIEW: 'tables.view',
  TABLES_MANAGE: 'tables.manage',

  ORDERS_VIEW: 'orders.view',
  ORDERS_CREATE: 'orders.create',
  ORDERS_UPDATE: 'orders.update',
  ORDERS_CANCEL: 'orders.cancel',

  KITCHEN_VIEW: 'kitchen.view',
  KITCHEN_UPDATE_STATUS: 'kitchen.update_status',

  INVENTORY_VIEW: 'inventory.view',
  INVENTORY_MANAGE: 'inventory.manage',
  INVENTORY_ADJUST: 'inventory.adjust',

  PRODUCTS_VIEW: 'products.view',
  PRODUCTS_MANAGE: 'products.manage',

  RECIPES_VIEW: 'recipes.view',
  RECIPES_MANAGE: 'recipes.manage',

  CASH_VIEW: 'cash.view',
  CASH_OPEN: 'cash.open',
  CASH_CLOSE: 'cash.close',

  SALES_VIEW: 'sales.view',
  SALES_CREATE: 'sales.create',

  REPORTS_VIEW: 'reports.view',

  USERS_VIEW: 'users.view',
  USERS_MANAGE: 'users.manage',

  SETTINGS_VIEW: 'settings.view',
  SETTINGS_MANAGE: 'settings.manage',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
