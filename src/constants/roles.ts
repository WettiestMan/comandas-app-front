/**
 * Role codes as returned by Laravel (`roles[].code`).
 * Keep in sync with the backend's roles table.
 */
export const ROLES = {
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
  WAITER: 'WAITER',
  KITCHEN_HOT: 'KITCHEN_HOT',
  KITCHEN_COLD: 'KITCHEN_COLD',
  BAR: 'BAR',
  CASHIER: 'CASHIER',
  WAREHOUSE: 'WAREHOUSE',
} as const

export type RoleCode = (typeof ROLES)[keyof typeof ROLES]

/** Fallback display labels, used only if the backend doesn't send `roles[].name`. */
export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: 'Administrador',
  SUPERVISOR: 'Supervisor',
  WAITER: 'Mesero',
  KITCHEN_HOT: 'Cocina Caliente',
  KITCHEN_COLD: 'Cocina Fría',
  BAR: 'Bar',
  CASHIER: 'Cajero',
  WAREHOUSE: 'Almacén',
}
