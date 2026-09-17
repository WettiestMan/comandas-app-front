export const ACCESS_PERMISSION_CATALOG = [
  { slug: 'mesas.ver', name: 'Ver Mesas', group: 'Mesas' },
  { slug: 'mesas.crear', name: 'Crear/Editar Mesas', group: 'Mesas' },
  { slug: 'mesas.sesion', name: 'Abrir/Cerrar Sesión Mesa', group: 'Mesas' },
  { slug: 'cuentas.gestionar', name: 'Gestionar Cuentas', group: 'Cuentas' },
  { slug: 'comandas.crear', name: 'Crear Comandas', group: 'Comandas' },
  { slug: 'comandas.modificar', name: 'Modificar Comandas', group: 'Comandas' },
  { slug: 'comandas.cancelar', name: 'Cancelar Comandas', group: 'Comandas' },
  { slug: 'kds.ver', name: 'Ver KDS', group: 'Cocina' },
  { slug: 'kds.gestionar', name: 'Gestionar Preparación', group: 'Cocina' },
  { slug: 'inventario.ver', name: 'Ver Inventario', group: 'Inventario' },
  { slug: 'inventario.ajustar', name: 'Ajustar Stock', group: 'Inventario' },
  { slug: 'inventario.recetas', name: 'Gestionar Recetas', group: 'Inventario' },
  { slug: 'inventario.mermas', name: 'Registrar Mermas', group: 'Inventario' },
  { slug: 'inventario.compras', name: 'Gestionar Compras', group: 'Inventario' },
  { slug: 'ventas.cobrar', name: 'Cobrar Cuentas', group: 'Ventas' },
  { slug: 'ventas.anular', name: 'Anular Ventas', group: 'Ventas' },
  { slug: 'reportes.ver', name: 'Ver Reportes', group: 'Reportes' },
  { slug: 'usuarios.administrar', name: 'Administrar Usuarios y Roles', group: 'Administración' },
  { slug: 'configuracion.administrar', name: 'Configuración General', group: 'Administración' },
  { slug: 'auditoria.ver', name: 'Ver Auditoría', group: 'Auditoría' },
] as const

export const ACCESS_ROLE_CATALOG = [
  {
    slug: 'admin',
    name: 'Administrador',
    description: 'Acceso total al sistema',
    permissions: ACCESS_PERMISSION_CATALOG.map((item) => item.slug),
  },
  {
    slug: 'supervisor',
    name: 'Supervisor',
    description: 'Control operativo, reportes y aprobaciones',
    permissions: [
      'mesas.ver',
      'mesas.sesion',
      'cuentas.gestionar',
      'comandas.crear',
      'comandas.modificar',
      'comandas.cancelar',
      'kds.ver',
      'inventario.ver',
      'ventas.cobrar',
      'reportes.ver',
    ],
  },
  {
    slug: 'mesero',
    name: 'Mesero',
    description: 'Atención a mesas, cuentas y comandas',
    permissions: ['mesas.ver', 'mesas.sesion', 'cuentas.gestionar', 'comandas.crear', 'comandas.modificar'],
  },
  {
    slug: 'cajero',
    name: 'Cajero',
    description: 'Cierre de cuentas y cobros',
    permissions: ['mesas.ver', 'cuentas.gestionar', 'ventas.cobrar'],
  },
  {
    slug: 'cocina_caliente',
    name: 'Cocina Caliente',
    description: 'Operador de KDS Cocina Caliente',
    permissions: ['kds.ver', 'kds.gestionar'],
  },
  {
    slug: 'cocina_fria',
    name: 'Cocina Fría',
    description: 'Operador de KDS Cocina Fría',
    permissions: ['kds.ver', 'kds.gestionar'],
  },
  {
    slug: 'barra',
    name: 'Barra',
    description: 'Operador de KDS Barra y Bebidas',
    permissions: ['kds.ver', 'kds.gestionar'],
  },
  {
    slug: 'almacen',
    name: 'Almacén',
    description: 'Gestión de stock, compras y mermas',
    permissions: [
      'inventario.ver',
      'inventario.ajustar',
      'inventario.recetas',
      'inventario.mermas',
      'inventario.compras',
    ],
  },
] as const

export const ACCESS_USER_CATALOG = [
  { name: 'Administrador Sistema', email: 'admin@restaurante.com', role: 'admin' },
  { name: 'Supervisor Turno', email: 'supervisor@restaurante.com', role: 'supervisor' },
  { name: 'Carlos Mesero', email: 'mesero@restaurante.com', role: 'mesero' },
  { name: 'Ana Cajera', email: 'caja@restaurante.com', role: 'cajero' },
  { name: 'Chef Juan (Caliente)', email: 'cocina@restaurante.com', role: 'cocina_caliente' },
  { name: 'Chef Maria (Fría)', email: 'cocinafria@restaurante.com', role: 'cocina_fria' },
  { name: 'Bartender Luis', email: 'barra@restaurante.com', role: 'barra' },
  { name: 'Almacenero Pedro', email: 'almacen@restaurante.com', role: 'almacen' },
] as const

export const SYSTEM_ROLE_SLUGS = ACCESS_ROLE_CATALOG.map((item) => item.slug)

export function permissionIdFromSlug(slug: string): string {
  return `perm-${slug.replaceAll('.', '-')}`
}

export function roleIdFromSlug(slug: string): string {
  return `role-${slug.replaceAll('_', '-')}`
}

export function groupPermissions<T extends { group: string }>(items: T[]): Array<{ group: string; items: T[] }> {
  const groups: Array<{ group: string; items: T[] }> = []
  for (const item of items) {
    const current = groups.find((group) => group.group === item.group)
    if (current) {
      current.items.push(item)
    } else {
      groups.push({ group: item.group, items: [item] })
    }
  }
  return groups
}
