import type { StatusVariant } from '@/types/common.types'
import type { AccountStatus } from '@/modules/tables/types/accounts.types'
import type { OrderItemStatus } from '@/modules/tables/types/orders.types'
import type { TableStatus, TableStatusFilter } from '@/modules/tables/types/tables.types'

export const TABLE_STATUS_LABELS: Record<TableStatus, string> = {
  AVAILABLE: 'Libre',
  OCCUPIED: 'Ocupada',
  PAYMENT_PENDING: 'Pendiente de pago',
  OUT_OF_SERVICE: 'Fuera de servicio',
}

export const TABLE_FILTER_LABELS: Record<TableStatusFilter, string> = {
  ALL: 'Todas',
  AVAILABLE: 'Libres',
  OCCUPIED: 'Ocupadas',
  PAYMENT_PENDING: 'Pendientes de pago',
  OUT_OF_SERVICE: 'Fuera de servicio',
}

export const TABLE_STATUS_BADGE: Record<TableStatus, StatusVariant> = {
  AVAILABLE: 'success',
  OCCUPIED: 'warning',
  PAYMENT_PENDING: 'info',
  OUT_OF_SERVICE: 'default',
}

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  OPEN: 'Abierta',
  PARTIALLY_PAID: 'Pago parcial',
  PAID: 'Pagada',
  CANCELLED: 'Anulada',
}

export const ACCOUNT_STATUS_BADGE: Record<AccountStatus, StatusVariant> = {
  OPEN: 'info',
  PARTIALLY_PAID: 'warning',
  PAID: 'success',
  CANCELLED: 'danger',
}

export const ORDER_ITEM_STATUS_LABELS: Record<OrderItemStatus, string> = {
  DRAFT: 'Borrador',
  PENDING: 'Pendiente',
  IN_PREPARATION: 'Preparando',
  READY: 'Listo',
  WAITING_COORDINATION: 'Esperando coordinación',
  READY_TO_SERVE: 'Listo para servir',
  SERVED: 'Servido',
  CANCELLED: 'Cancelado',
  REJECTED: 'Rechazado',
}

export const ORDER_ITEM_STATUS_BADGE: Record<OrderItemStatus, StatusVariant> = {
  DRAFT: 'default',
  PENDING: 'info',
  IN_PREPARATION: 'warning',
  READY: 'success',
  WAITING_COORDINATION: 'warning',
  READY_TO_SERVE: 'success',
  SERVED: 'success',
  CANCELLED: 'danger',
  REJECTED: 'danger',
}

export const GENERAL_ACCOUNT_NAME = 'Cuenta General'

export const DEFAULT_DRAFT_NOTES = ''
