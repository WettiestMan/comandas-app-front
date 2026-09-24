import type { StatusVariant } from '@/types/common.types'
import { PERMISSIONS } from '@/constants/permissions'
import type { KitchenItemStatus, SemaphoreTone, ServiceCourse, ServiceMode } from '@/modules/kitchen/types/kitchen.types'

export const KITCHEN_ITEM_STATUSES = [
  'PENDING',
  'IN_PREPARATION',
  'READY',
  'WAITING_COORDINATION',
  'READY_TO_SERVE',
  'SERVED',
  'CANCELLED',
  'REJECTED',
] as const

export const SERVICE_COURSES = ['STARTER', 'MAIN', 'DESSERT', 'DRINK', 'OTHER'] as const

export const SERVICE_MODES = ['AS_READY', 'COORDINATED'] as const

export const KITCHEN_STATUS_LABELS: Record<KitchenItemStatus, string> = {
  PENDING: 'Pendiente de preparar',
  IN_PREPARATION: 'En preparación',
  READY: 'Preparación completa · Pendiente de liberar',
  WAITING_COORDINATION: 'Preparación completa · Pendiente de liberar',
  READY_TO_SERVE: 'Listo para entregar',
  SERVED: 'Entregado',
  CANCELLED: 'Cancelado',
  REJECTED: 'Rechazado',
}

export const KITCHEN_STATUS_BADGE: Record<KitchenItemStatus, StatusVariant> = {
  PENDING: 'info',
  IN_PREPARATION: 'warning',
  READY: 'success',
  WAITING_COORDINATION: 'warning',
  READY_TO_SERVE: 'success',
  SERVED: 'success',
  CANCELLED: 'danger',
  REJECTED: 'danger',
}

export const COURSE_LABELS: Record<ServiceCourse, string> = {
  STARTER: 'Entrada',
  MAIN: 'Fondo',
  DESSERT: 'Postre',
  DRINK: 'Bebida',
  OTHER: 'Otro',
}

export const SERVICE_MODE_LABELS: Record<ServiceMode, string> = {
  AS_READY: 'Salida individual',
  COORDINATED: 'Salida coordinada',
}

export const PASS_MODE_LABELS: Record<ServiceMode, string> = {
  AS_READY: 'Entrega individual',
  COORDINATED: 'Entrega conjunta',
}

export const SERVICE_MODE_HELP: Record<ServiceMode, string> = {
  AS_READY: 'Cada cantidad preparada queda disponible para entregar.',
  COORDINATED: 'Las cantidades preparadas esperan liberación del grupo (entrada, fondo, postre o bebida).',
}

export const SEMAPHORE_LABELS: Record<SemaphoreTone, string> = {
  NORMAL: 'Normal',
  WARNING: 'Por vencer',
  DELAYED: 'Demorado',
}

export const KITCHEN_BOARD_COLUMNS = ['PENDING', 'IN_PREPARATION', 'READY'] as const

export const ACTIVE_KITCHEN_STATUSES: KitchenItemStatus[] = [
  'PENDING',
  'IN_PREPARATION',
  'READY',
  'WAITING_COORDINATION',
  'READY_TO_SERVE',
]

export const TERMINAL_KITCHEN_STATUSES: KitchenItemStatus[] = ['SERVED', 'CANCELLED', 'REJECTED']

export const READY_COLUMN_STATUSES: KitchenItemStatus[] = ['READY', 'WAITING_COORDINATION', 'READY_TO_SERVE']

export const KITCHEN_AREA_ICONS = [
  { value: 'flame', label: 'Fuego' },
  { value: 'snowflake', label: 'Frío' },
  { value: 'wine', label: 'Barra' },
  { value: 'cake', label: 'Postres' },
  { value: 'utensils', label: 'Cocina' },
] as const

/**
 * Operational KDS actions map to the seeded Laravel catalog.
 * `kitchen.release_coordination` is reserved for a future split;
 * until then release uses `kds.gestionar`.
 */
export const KITCHEN_PERMISSIONS = {
  VIEW: PERMISSIONS.KDS_VER,
  MANAGE: PERMISSIONS.KDS_GESTIONAR,
  RELEASE: PERMISSIONS.KDS_GESTIONAR,
} as const

export const ROLE_DEFAULT_KITCHEN_AREA: Record<string, string> = {
  COCINA_CALIENTE: 'cocina-caliente',
  COCINA_FRIA: 'cocina-fria',
  BARRA: 'barra',
}

export const CATEGORY_TO_COURSE: Record<string, ServiceCourse> = {
  'Entradas y Piques': 'STARTER',
  'Platos Fuertes / Fondos': 'MAIN',
  Postres: 'DESSERT',
  'Bebidas y Coctelería': 'DRINK',
}

export function courseFromCategory(category: string): ServiceCourse {
  return CATEGORY_TO_COURSE[category] ?? 'OTHER'
}
