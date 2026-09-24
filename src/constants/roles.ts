/**
 * Role codes as returned by Laravel (`roles[].code`).
 * Keep in sync with the backend's roles table.
 */
export const ROLES = {
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
  MESERO: 'MESERO',
  CAJERO: 'CAJERO',
  COCINA_CALIENTE: 'COCINA_CALIENTE',
  COCINA_FRIA: 'COCINA_FRIA',
  BARRA: 'BARRA',
  ALMACEN: 'ALMACEN',
} as const

export type RoleCode = (typeof ROLES)[keyof typeof ROLES]

/** Fallback display labels, used only if the backend doesn't send `roles[].name`. */
export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: 'Administrador',
  SUPERVISOR: 'Supervisor',
  MESERO: 'Mesero',
  CAJERO: 'Cajero',
  COCINA_CALIENTE: 'Cocina Caliente',
  COCINA_FRIA: 'Cocina Fría',
  BARRA: 'Barra',
  ALMACEN: 'Almacén',
}
