/**
 * Granular permission codes, as returned by Laravel (`permissions: string[]`).
 * Prefer these over role names for gating UI — a role is just a bundle of permissions.
 *
 * This is the exact, confirmed catalog provided by the backend team (8-role
 * reference table). Modules that don't yet have a dedicated permission
 * (Productos, Ventas/historial, Usuarios, Configuración) are gated by
 * `RoleGuard` (ADMIN-only) instead of a made-up permission string — see
 * `docs/backend-auth-contract.md` for the pending-decision note.
 */
export const PERMISSIONS = {
  MESAS_VER: 'mesas.ver',
  MESAS_SESION: 'mesas.sesion',

  CUENTAS_GESTIONAR: 'cuentas.gestionar',

  COMANDAS_CREAR: 'comandas.crear',
  COMANDAS_MODIFICAR: 'comandas.modificar',
  COMANDAS_CANCELAR: 'comandas.cancelar',

  KDS_VER: 'kds.ver',
  KDS_GESTIONAR: 'kds.gestionar',

  INVENTARIO_VER: 'inventario.ver',
  INVENTARIO_AJUSTAR: 'inventario.ajustar',
  INVENTARIO_RECETAS: 'inventario.recetas',
  INVENTARIO_MERMAS: 'inventario.mermas',
  INVENTARIO_COMPRAS: 'inventario.compras',

  VENTAS_COBRAR: 'ventas.cobrar',

  REPORTES_VER: 'reportes.ver',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
