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

export interface KitchenStationGroup {
  key: string
  tableId: string
  tableName: string
  tableSessionId: string
  accountId: string
  accountLabel: string
  kitchenArea: KitchenItem['kitchenArea']
  items: KitchenItem[]
  readyCount: number
  total: number
}

export function groupItemsByStation(items: KitchenItem[]): KitchenStationGroup[] {
  const map = new Map<string, KitchenItem[]>()
  for (const item of items) {
    const key = `${item.tableId}:${item.accountId}:${item.kitchenArea.id || item.kitchenArea.slug}`
    const current = map.get(key) ?? []
    current.push(item)
    map.set(key, current)
  }

  return [...map.entries()]
    .map(([key, groupItems]) => {
      const sample = groupItems[0]
      const readyCount = groupItems.filter(
        (item) =>
          item.status === 'READY' ||
          item.status === 'WAITING_COORDINATION' ||
          item.status === 'READY_TO_SERVE' ||
          item.status === 'SERVED',
      ).length
      return {
        key,
        tableId: sample?.tableId ?? '',
        tableName: sample?.tableName ?? 'Mesa',
        tableSessionId: sample?.tableSessionId ?? '',
        accountId: sample?.accountId ?? '',
        accountLabel: sample?.accountLabel ?? 'Cuenta General',
        kitchenArea: sample?.kitchenArea ?? { id: '', name: 'Cocina', slug: '', color: 'gray' },
        items: groupItems,
        readyCount,
        total: groupItems.length,
      }
    })
    .sort((a, b) => a.tableName.localeCompare(b.tableName, 'es'))
}
