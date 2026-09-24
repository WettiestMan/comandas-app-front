/**
 * Granular permission codes, as returned by Laravel (`permissions: string[]`).
 * Prefer these over role names for gating UI — a role is just a bundle of permissions.
 *
 * This is the exact, confirmed catalog provided by the backend team (8-role
 * reference table). Modules that don't yet have a dedicated permission
 * (Productos, Ventas/historial). Usuarios y Configuración usan
 * `usuarios.administrar` y `configuracion.administrar`.
 */
export const PERMISSIONS = {
  MESAS_VER: 'mesas.ver',
  MESAS_CREAR: 'mesas.crear',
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
  VENTAS_ANULAR: 'ventas.anular',

  REPORTES_VER: 'reportes.ver',

  USUARIOS_ADMINISTRAR: 'usuarios.administrar',
  CONFIGURACION_ADMINISTRAR: 'configuracion.administrar',
  AUDITORIA_VER: 'auditoria.ver',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
