import {
  ChartColumn,
  ClipboardList,
  CookingPot,
  CreditCard,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  Table2,
  Users,
  BookOpen,
  Layers,
  Truck,
} from 'lucide-react'
import { PERMISSIONS, type Permission } from '@/constants/permissions'
import { type RoleCode, ROLES } from '@/constants/roles'
import { ROUTES } from '@/constants/routes'
import type { IconComponent } from '@/types/common.types'

/** Visual accent used for icon backgrounds (sidebar bullets, dashboard quick-access cards). */
export type NavAccent =
  | 'blue'
  | 'indigo'
  | 'teal'
  | 'rose'
  | 'orange'
  | 'cyan'
  | 'amber'
  | 'green'
  | 'sky'
  | 'violet'
  | 'peach'
  | 'slate'

export interface NavigationItem {
  key: string
  label: string
  description: string
  path: string
  icon: IconComponent
  accent: NavAccent
  /** User must hold every one of these permissions for the item to be visible. */
  requiredPermissions: Permission[]
  /**
   * User must hold at least one of these roles for the item to be visible.
   * Used only for modules the backend hasn't exposed a granular permission
   * for yet (Productos, Ventas, Usuarios, Configuración) — see the "pending
   * decisions" note in `docs/backend-auth-contract.md`. Prefer
   * `requiredPermissions` once the backend defines the real permission.
   */
  requiredRoles?: RoleCode[]
  children?: NavigationItem[]
  order: number
}

/**
 * Single source of truth for the admin navigation: Sidebar links, dashboard
 * "quick access" cards and the Navbar's contextual title all read from here.
 * Add a module once and it shows up everywhere it should, filtered by
 * permissions (and, for a few modules, role — see `requiredRoles` above).
 */
export const navigationConfig: NavigationItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Ventas del día, KPIs de rendimiento y gráficas operativas en tiempo real.',
    path: ROUTES.dashboard,
    icon: LayoutDashboard,
    accent: 'blue',
    // No permission is tied to the dashboard in the backend contract — every
    // authenticated user can land here (ADMIN and SUPERVISOR do, by default).
    requiredPermissions: [],
    order: 10,
  },
  {
    key: 'tables',
    label: 'Mesas',
    description: 'Ocupación del salón, apertura de mesas, comandas y cuentas.',
    path: ROUTES.tables,
    icon: Table2,
    accent: 'indigo',
    requiredPermissions: [PERMISSIONS.MESAS_VER],
    order: 20,
  },
  {
    key: 'orders',
    label: 'Pedidos',
    description: 'Toma de comandas, control de cocina y facturación directa.',
    path: ROUTES.orders,
    icon: ClipboardList,
    accent: 'teal',
    requiredPermissions: [PERMISSIONS.COMANDAS_CREAR],
    order: 30,
  },
  {
    key: 'kitchen',
    label: 'Cocina',
    description: 'KDS, coordinación de pase y despacho a mesa.',
    path: ROUTES.kitchen,
    icon: CookingPot,
    accent: 'rose',
    requiredPermissions: [PERMISSIONS.KDS_VER],
    order: 40,
    children: [
      {
        key: 'kitchen-kds',
        label: 'KDS',
        description: 'Cola de preparación en tiempo real por estación.',
        path: ROUTES.kitchen,
        icon: CookingPot,
        accent: 'rose',
        requiredPermissions: [PERMISSIONS.KDS_VER],
        order: 41,
      },
      {
        key: 'kitchen-coordination',
        label: 'Coordinación',
        description: 'Pase / expediter por mesa y course.',
        path: ROUTES.kitchenCoordination,
        icon: Layers,
        accent: 'rose',
        requiredPermissions: [PERMISSIONS.KDS_VER],
        order: 42,
      },
      {
        key: 'kitchen-dispatch',
        label: 'Despacho',
        description: 'Platos listos para servir, agrupados por mesa.',
        path: ROUTES.kitchenDispatch,
        icon: Truck,
        accent: 'rose',
        requiredPermissions: [PERMISSIONS.KDS_VER],
        order: 43,
      },
    ],
  },
  {
    key: 'inventory',
    label: 'Inventario',
    description: 'Alertas de stock bajo, mercadería y actualización de recetas.',
    path: ROUTES.inventory,
    icon: Package,
    accent: 'orange',
    requiredPermissions: [PERMISSIONS.INVENTARIO_VER],
    order: 50,
  },
  {
    key: 'products',
    label: 'Productos',
    description: 'Catálogo de productos, precios y disponibilidad por sucursal.',
    path: ROUTES.products,
    icon: ShoppingBag,
    accent: 'cyan',
    // Pending: backend hasn't defined a `productos.*` permission yet.
    requiredPermissions: [],
    requiredRoles: [ROLES.ADMIN],
    order: 60,
  },
  {
    key: 'recipes',
    label: 'Recetas',
    description: 'Fichas técnicas, insumos y costeo de cada preparación.',
    path: ROUTES.recipes,
    icon: BookOpen,
    accent: 'amber',
    requiredPermissions: [PERMISSIONS.INVENTARIO_RECETAS],
    order: 70,
  },
  {
    key: 'cash',
    label: 'Caja',
    description: 'Apertura y cierre de turnos, arqueo diario y flujo de efectivo.',
    path: ROUTES.cash,
    icon: CreditCard,
    accent: 'green',
    requiredPermissions: [PERMISSIONS.VENTAS_COBRAR],
    order: 80,
  },
  {
    key: 'sales',
    label: 'Ventas',
    description: 'Historial de ventas, comprobantes y facturación electrónica.',
    path: ROUTES.sales,
    icon: Receipt,
    accent: 'sky',
    // Pending: backend hasn't defined a `ventas.ver` (history) permission yet,
    // only `ventas.cobrar` (charge at the register).
    requiredPermissions: [],
    requiredRoles: [ROLES.ADMIN],
    order: 90,
  },
  {
    key: 'reports',
    label: 'Reportes',
    description: 'Análisis financiero, exportaciones contables e historial detallado.',
    path: ROUTES.reports,
    icon: ChartColumn,
    accent: 'violet',
    requiredPermissions: [PERMISSIONS.REPORTES_VER],
    order: 100,
  },
  {
    key: 'users',
    label: 'Usuarios',
    description: 'Gestión de roles de personal, camareros, cajeros y chefs asignados.',
    path: ROUTES.users,
    icon: Users,
    accent: 'peach',
    requiredPermissions: [PERMISSIONS.USUARIOS_ADMINISTRAR],
    order: 110,
  },
  {
    key: 'settings',
    label: 'Configuración',
    description: 'Maestros del restaurante, sedes, cocina, catálogo, pagos, usuarios y roles.',
    path: ROUTES.settings,
    icon: Settings,
    accent: 'slate',
    requiredPermissions: [PERMISSIONS.CONFIGURACION_ADMINISTRAR],
    order: 120,
  },
]

/**
 * Filters the nav items visible to a user: every `requiredPermissions` entry
 * must be held, and — when `requiredRoles` is set — at least one of those
 * roles must be held too.
 */
export function filterNavigationForUser(
  items: NavigationItem[],
  permissions: Permission[],
  roles: RoleCode[],
): NavigationItem[] {
  const ownedRoles = new Set(roles)

  return items
    .filter((item) => {
      const permissionsOk = item.requiredPermissions.every((required) => permissions.includes(required))
      const rolesOk = !item.requiredRoles || item.requiredRoles.some((role) => ownedRoles.has(role))
      return permissionsOk && rolesOk
    })
    .map((item) => ({
      ...item,
      children: item.children ? filterNavigationForUser(item.children, permissions, roles) : undefined,
    }))
    .slice()
    .sort((a, b) => a.order - b.order)
}

export function findNavigationItemByPath(path: string): NavigationItem | undefined {
  for (const item of navigationConfig) {
    if (item.children) {
      const child = [...item.children].sort((a, b) => b.path.length - a.path.length).find((entry) => path === entry.path || path.startsWith(`${entry.path}/`))
      if (child) return child
    }
    if (path === item.path || path.startsWith(`${item.path}/`)) return item
  }
  return undefined
}
