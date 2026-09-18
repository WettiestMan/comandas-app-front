import {
  ACTIVE_KITCHEN_STATUSES,
  READY_COLUMN_STATUSES,
} from '@/modules/kitchen/constants/kitchen.constants'
import type { KitchenBoardColumn, KitchenItem, KitchenItemStatus } from '@/modules/kitchen/types/kitchen.types'
import { isDelayedItem } from '@/modules/kitchen/utils/kitchenTime'

export function isActiveKitchenStatus(status: KitchenItemStatus): boolean {
  return ACTIVE_KITCHEN_STATUSES.includes(status)
}

export function columnForItem(item: KitchenItem): KitchenBoardColumn | null {
  if (item.status === 'PENDING') return 'PENDING'
  if (item.status === 'IN_PREPARATION') return 'IN_PREPARATION'
  if (READY_COLUMN_STATUSES.includes(item.status)) return 'READY'
  return null
}

export function itemsInColumn(items: KitchenItem[], column: KitchenBoardColumn): KitchenItem[] {
  return items.filter((item) => columnForItem(item) === column)
}

export function countMetrics(items: KitchenItem[], now: number) {
  return {
    pending: items.filter((item) => item.status === 'PENDING').length,
    preparing: items.filter((item) => item.status === 'IN_PREPARATION').length,
    ready: items.filter((item) => READY_COLUMN_STATUSES.includes(item.status)).length,
    delayed: items.filter((item) => isDelayedItem(item, now)).length,
  }
}

export function filterByArea(items: KitchenItem[], areaId: string | 'all'): KitchenItem[] {
  if (areaId === 'all') return items
  return items.filter((item) => item.kitchenArea.id === areaId || item.kitchenArea.slug === areaId)
}

export function groupItemsByOrder(items: KitchenItem[]): KitchenItem[][] {
  const map = new Map<string, KitchenItem[]>()
  for (const item of items) {
    const current = map.get(item.orderId) ?? []
    current.push(item)
    map.set(item.orderId, current)
  }
  return [...map.values()]
}

export function groupKey(item: KitchenItem): string {
  return `${item.tableSessionId}:${item.accountId}:${item.serviceCourse}`
}
