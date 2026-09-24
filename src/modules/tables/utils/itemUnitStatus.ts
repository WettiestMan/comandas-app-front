import { deriveKitchenQuantities } from '@/modules/kitchen/utils/kitchenQuantities'
import { PASS_MODE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { ServiceMode } from '@/modules/kitchen/types/kitchen.types'
import type { Order, OrderItem } from '@/modules/tables/types'

export type ItemUnitStatusKey =
  | 'pending_send'
  | 'pending_prep'
  | 'preparing'
  | 'prepared'
  | 'ready'
  | 'served'
  | 'cancelled'
  | 'rejected'

export interface ItemUnitPart {
  key: ItemUnitStatusKey
  qty: number
  label: string
}

export function itemKitchenQuantities(item: Pick<OrderItem, 'quantity' | 'startedQty' | 'preparedQty' | 'releasedQty' | 'servedQty' | 'startedAt'>) {
  return deriveKitchenQuantities({
    quantity: item.quantity,
    startedQty: item.startedQty,
    preparedQty: item.preparedQty,
    releasedQty: item.releasedQty,
    servedQty: item.servedQty,
    preparationStartedAt: item.startedAt,
  })
}

function part(key: ItemUnitStatusKey, qty: number, singular: string, plural: string): ItemUnitPart {
  return { key, qty, label: qty === 1 ? singular : plural }
}

export function getItemUnitParts(item: OrderItem): ItemUnitPart[] {
  if (item.status === 'CANCELLED') {
    return [part('cancelled', item.quantity, 'cancelada', 'canceladas')]
  }
  if (item.status === 'REJECTED') {
    return [part('rejected', item.quantity, 'rechazada', 'rechazadas')]
  }
  if (item.status === 'DRAFT') {
    return [part('pending_send', item.quantity, 'pendiente de envío', 'pendientes de envío')]
  }

  if (item.status === 'SERVED' && item.servedQty < 1) {
    return [part('served', item.quantity, 'entregada', 'entregadas')]
  }

  const qty = itemKitchenQuantities(item)
  const parts: ItemUnitPart[] = []

  if (item.servedQty > 0) {
    parts.push(part('served', item.servedQty, 'entregada', 'entregadas'))
  }
  if (qty.toServeQty > 0) {
    parts.push(part('ready', qty.toServeQty, 'lista para entregar', 'listas para entregar'))
  }
  if (qty.toReleaseQty > 0) {
    parts.push(part('prepared', qty.toReleaseQty, 'preparada', 'preparadas'))
  }
  if (qty.preparingQty > 0) {
    parts.push(part('preparing', qty.preparingQty, 'en preparación', 'en preparación'))
  }
  if (qty.pendingQty > 0) {
    parts.push(part('pending_prep', qty.pendingQty, 'pendiente de preparación', 'pendientes de preparación'))
  }

  if (parts.length === 0) {
    return [part('pending_prep', item.quantity, 'pendiente de preparación', 'pendientes de preparación')]
  }

  return parts
}

export function formatItemUnitStatus(item: OrderItem): string {
  const parts = getItemUnitParts(item)
  if (parts.length === 1 && parts[0]) {
    const single = parts[0]
    if (single.key === 'pending_send') return 'Pendiente de envío'
    if (single.key === 'pending_prep') return 'Pendiente de preparación'
    if (single.key === 'preparing') return 'En preparación'
    if (single.key === 'prepared') return 'Preparado'
    if (single.key === 'ready') return 'Listo para entregar'
    if (single.key === 'served') return 'Entregado'
    if (single.key === 'cancelled') return 'Cancelado'
    return 'Rechazado'
  }
  return parts.map((entry) => `${entry.qty} ${entry.label}`).join(' · ')
}

export function isPartialItemDelivery(item: OrderItem): boolean {
  return item.status !== 'DRAFT' && item.servedQty > 0 && item.servedQty < item.quantity
}

export function orderActiveItems(order: Order): OrderItem[] {
  return order.items.filter((item) => item.status !== 'CANCELLED' && item.status !== 'REJECTED')
}

export function orderUnitTotals(order: Order) {
  const items = orderActiveItems(order)
  return items.reduce(
    (acc, item) => {
      const qty = itemKitchenQuantities(item)
      return {
        quantity: acc.quantity + item.quantity,
        served: acc.served + item.servedQty,
        prepared: acc.prepared + item.preparedQty,
        ready: acc.ready + qty.toServeQty,
        preparing: acc.preparing + qty.preparingQty,
        pending: acc.pending + qty.pendingQty,
      }
    },
    { quantity: 0, served: 0, prepared: 0, ready: 0, preparing: 0, pending: 0 },
  )
}

export function orderServiceMode(order: Order): ServiceMode | null {
  return order.items.find((item) => item.serviceMode)?.serviceMode ?? null
}

export function orderServiceModeLabel(order: Order): string | null {
  const mode = orderServiceMode(order)
  return mode ? PASS_MODE_LABELS[mode] : null
}

export function orderDeliveryLabel(order: Order): string {
  if (order.items.every((item) => item.status === 'DRAFT' || item.status === 'CANCELLED')) {
    return 'Pendiente de envío'
  }
  if (order.items.length > 0 && order.items.every((item) => item.status === 'CANCELLED' || item.status === 'REJECTED')) {
    return 'Cancelada'
  }
  const totals = orderUnitTotals(order)
  if (totals.quantity > 0 && totals.served >= totals.quantity) return 'Entrega completada'
  if (totals.served > 0) return 'Entrega parcial'
  if (totals.ready > 0) return 'Listo para entregar'
  if (totals.preparing > 0) return 'En preparación'
  return 'Pendiente de preparación'
}

export function orderLineTotal(order: Order): number {
  return order.items
    .filter((item) => item.status !== 'CANCELLED' && item.status !== 'REJECTED')
    .reduce((sum, item) => sum + item.lineTotal, 0)
}
