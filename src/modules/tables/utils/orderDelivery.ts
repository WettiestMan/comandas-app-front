import type { Order, OrderServiceMode, TableSession } from '@/modules/tables/types'

export const ORDER_DELIVERY_LABELS: Record<OrderServiceMode, string> = {
  AS_READY: 'Individual',
  COORDINATED: 'Conjunta',
}

export const ORDER_DELIVERY_HELP: Record<OrderServiceMode, string> = {
  AS_READY: 'Cada plato puede entregarse cuando esté listo.',
  COORDINATED: 'Todos los platos de este envío se entregan juntos.',
}

export function parseOrderServiceMode(value: string | null | undefined): OrderServiceMode | null {
  return value === 'AS_READY' || value === 'COORDINATED' ? value : null
}

export function inheritedServiceMode(session: Pick<TableSession, 'serviceMode'> | null | undefined): OrderServiceMode {
  return session?.serviceMode === 'AS_READY' ? 'AS_READY' : 'COORDINATED'
}

export function effectiveOrderServiceMode(
  order: Pick<Order, 'serviceMode'> | null | undefined,
  session: Pick<TableSession, 'serviceMode'> | null | undefined,
): OrderServiceMode {
  return order?.serviceMode ?? inheritedServiceMode(session)
}
