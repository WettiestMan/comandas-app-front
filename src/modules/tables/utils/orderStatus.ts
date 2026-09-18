import type { Order } from '@/modules/tables/types'

export function isDraftOrder(order: Order): boolean {
  return (
    order.status === 'DRAFT' &&
    order.items.every((item) => item.status === 'DRAFT' || item.status === 'CANCELLED')
  )
}

export function isSentOrder(order: Order): boolean {
  return !isDraftOrder(order)
}
