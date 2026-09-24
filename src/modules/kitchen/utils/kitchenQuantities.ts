import type { KitchenBoardColumn, KitchenItem } from '@/modules/kitchen/types/kitchen.types'

export interface KitchenUnitCounts {
  pending: number
  preparing: number
  ready: number
  served: number
}

export function deriveKitchenQuantities(item: Pick<
  KitchenItem,
  'quantity' | 'startedQty' | 'preparedQty' | 'releasedQty' | 'servedQty' | 'preparationStartedAt'
>): Pick<KitchenItem, 'startedQty' | 'pendingQty' | 'preparingQty' | 'availableQty' | 'toPrepareQty' | 'toReleaseQty' | 'toServeQty'> {
  const quantity = Math.max(0, item.quantity)
  const preparedQty = Math.max(0, item.preparedQty)
  const releasedQty = Math.max(0, item.releasedQty)
  const servedQty = Math.max(0, item.servedQty)
  const inferredStarted =
    item.startedQty > 0
      ? item.startedQty
      : item.preparationStartedAt || preparedQty > 0
        ? quantity
        : 0
  const startedQty = Math.min(quantity, Math.max(preparedQty, inferredStarted))

  return {
    startedQty,
    pendingQty: Math.max(0, quantity - startedQty),
    preparingQty: Math.max(0, startedQty - preparedQty),
    availableQty: Math.max(0, preparedQty - servedQty),
    toPrepareQty: Math.max(0, quantity - preparedQty),
    toReleaseQty: Math.max(0, preparedQty - releasedQty),
    toServeQty: Math.max(0, releasedQty - servedQty),
  }
}

export function countKitchenUnits(items: KitchenItem[]): KitchenUnitCounts {
  return items.reduce<KitchenUnitCounts>(
    (counts, item) => ({
      pending: counts.pending + item.pendingQty,
      preparing: counts.preparing + item.preparingQty,
      ready: counts.ready + item.availableQty,
      served: counts.served + item.servedQty,
    }),
    { pending: 0, preparing: 0, ready: 0, served: 0 },
  )
}

export function itemMatchesPrepTab(item: KitchenItem, tab: KitchenBoardColumn): boolean {
  if (tab === 'PENDING') return item.pendingQty > 0
  if (tab === 'IN_PREPARATION') return item.preparingQty > 0
  return item.availableQty > 0
}

export function progressPrepared(item: KitchenItem): { done: number; total: number } {
  return { done: item.preparedQty, total: item.quantity }
}
