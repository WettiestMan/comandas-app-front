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
} from 'lucide-react'
import { PERMISSIONS, type Permission } from '@/constants/permissions'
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
  order: number
}

/**
 * Single source of truth for the admin navigation: Sidebar links, dashboard
 * "quick access" cards and the Navbar's contextual title all read from here.
 * Add a module once and it shows up everywhere it should, filtered by permissions.
 */
export const navigationConfig: NavigationItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Ventas del día, KPIs de rendimiento y gráficas operativas en tiempo real.',
    path: ROUTES.dashboard,
    icon: LayoutDashboard,
    accent: 'blue',
    requiredPermissions: [PERMISSIONS.DASHBOARD_VIEW],
    order: 10,
  },
  {
    key: 'tables',
    label: 'Mesas',
    description: 'Monitorea la ocupación del salón, asigna comensales y estados de limpieza.',
    path: ROUTES.tables,
    icon: Table2,
    accent: 'indigo',
    requiredPermissions: [PERMISSIONS.TABLES_VIEW],
    order: 20,
  },
  {
    key: 'orders',
    label: 'Pedidos',
    description: 'Toma de comandas, control de cocina y facturación directa.',
    path: ROUTES.orders,
    icon: ClipboardList,
    accent: 'teal',
    requiredPermissions: [PERMISSIONS.ORDERS_VIEW],
    order: 30,
  },
  {
    key: 'kitchen',
    label: 'Cocina',
    description: 'Cola de preparación en tiempo real por estación de cocina y bar.',
    path: ROUTES.kitchen,
    icon: CookingPot,
    accent: 'rose',
    requiredPermissions: [PERMISSIONS.KITCHEN_VIEW],
    order: 40,
  },
  {
    key: 'inventory',
    label: 'Inventario',
    description: 'Alertas de stock bajo, mercadería y actualización de recetas.',
    path: ROUTES.inventory,
    icon: Package,
    accent: 'orange',
    requiredPermissions: [PERMISSIONS.INVENTORY_VIEW],
    order: 50,
  },
  {
    key: 'products',
    label: 'Productos',
    description: 'Catálogo de productos, precios y disponibilidad por sucursal.',
    path: ROUTES.products,
    icon: ShoppingBag,
    accent: 'cyan',
    requiredPermissions: [PERMISSIONS.PRODUCTS_VIEW],
    order: 60,
  },
  {
    key: 'recipes',
    label: 'Recetas',
    description: 'Fichas técnicas, insumos y costeo de cada preparación.',
    path: ROUTES.recipes,
    icon: BookOpen,
    accent: 'amber',
    requiredPermissions: [PERMISSIONS.RECIPES_VIEW],
    order: 70,
  },
  {
    key: 'cash-register',
    label: 'Caja',
    description: 'Apertura y cierre de turnos, arqueo diario y flujo de efectivo.',
    path: ROUTES.cashRegister,
    icon: CreditCard,
    accent: 'green',
    requiredPermissions: [PERMISSIONS.CASH_VIEW],
    order: 80,
  },
  {
    key: 'sales',
    label: 'Ventas',
    description: 'Historial de ventas, comprobantes y facturación electrónica.',
    path: ROUTES.sales,
    icon: Receipt,
    accent: 'sky',
    requiredPermissions: [PERMISSIONS.SALES_VIEW],
    order: 90,
  },
  {
    key: 'reports',
    label: 'Reportes',
    description: 'Análisis financiero, exportaciones contables e historial detallado.',
    path: ROUTES.reports,
    icon: ChartColumn,
    accent: 'violet',
    requiredPermissions: [PERMISSIONS.REPORTS_VIEW],
    order: 100,
  },
  {
    key: 'users',
    label: 'Usuarios',
    description: 'Gestión de roles de personal, camareros, cajeros y chefs asignados.',
    path: ROUTES.users,
    icon: Users,
    accent: 'peach',
    requiredPermissions: [PERMISSIONS.USERS_VIEW],
    order: 110,
  },
  {
    key: 'settings',
    label: 'Configuración',
    description: 'Ajustes globales del local, impresoras de cocina y parámetros generales.',
    path: ROUTES.settings,
    icon: Settings,
    accent: 'slate',
    requiredPermissions: [PERMISSIONS.SETTINGS_VIEW],
    order: 120,
  },
]

export function filterNavigationByPermissions(
  items: NavigationItem[],
  permissions: Permission[],
): NavigationItem[] {
  return items
    .filter((item) => item.requiredPermissions.every((required) => permissions.includes(required)))
    .slice()
    .sort((a, b) => a.order - b.order)
}

export function findNavigationItemByPath(path: string): NavigationItem | undefined {
  return navigationConfig.find((item) => path === item.path || path.startsWith(`${item.path}/`))
}
