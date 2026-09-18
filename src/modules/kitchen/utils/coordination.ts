import { TERMINAL_KITCHEN_STATUSES } from '@/modules/kitchen/constants/kitchen.constants'
import type { CoordinationGroup, DispatchGroup, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import { groupKey } from '@/modules/kitchen/utils/kitchenStatus'
import { elapsedMs } from '@/modules/kitchen/utils/kitchenTime'

function activePeers(items: KitchenItem[], item: KitchenItem): KitchenItem[] {
  return items.filter(
    (candidate) =>
      candidate.tableSessionId === item.tableSessionId &&
      candidate.accountId === item.accountId &&
      candidate.serviceCourse === item.serviceCourse &&
      !TERMINAL_KITCHEN_STATUSES.includes(candidate.status),
  )
}

export function isGroupComplete(items: KitchenItem[], item: KitchenItem): boolean {
  const peers = activePeers(items, item)
  if (peers.length === 0) return true
  return peers.every((peer) =>
    peer.status === 'READY' || peer.status === 'WAITING_COORDINATION' || peer.status === 'READY_TO_SERVE',
  )
}

export function nextStatusAfterReady(items: KitchenItem[], item: KitchenItem): KitchenItem['status'] {
  if (item.serviceMode === 'AS_READY') {
    return 'READY_TO_SERVE'
  }
  return isGroupComplete(items, { ...item, status: 'READY' }) ? 'READY_TO_SERVE' : 'WAITING_COORDINATION'
}

export function promoteGroup(items: KitchenItem[], item: KitchenItem, readyToServeAt: string): KitchenItem[] {
  const key = groupKey(item)
  return items.map((candidate) => {
    if (groupKey(candidate) !== key) return candidate
    if (TERMINAL_KITCHEN_STATUSES.includes(candidate.status)) return candidate
    if (candidate.status === 'READY' || candidate.status === 'WAITING_COORDINATION' || candidate.id === item.id) {
      return {
        ...candidate,
        status: 'READY_TO_SERVE',
        readyAt: candidate.readyAt ?? readyToServeAt,
        readyToServeAt: candidate.readyToServeAt ?? readyToServeAt,
      }
    }
    return candidate
  })
}

export function buildCoordinationGroups(items: KitchenItem[]): CoordinationGroup[] {
  const map = new Map<string, KitchenItem[]>()
  for (const item of items) {
    if (item.serviceMode !== 'COORDINATED') continue
    if (TERMINAL_KITCHEN_STATUSES.includes(item.status)) continue
    if (item.status === 'PENDING') continue
    const key = groupKey(item)
    const current = map.get(key) ?? []
    current.push(item)
    map.set(key, current)
  }

  const groups: CoordinationGroup[] = []
  for (const [key, groupItems] of map) {
    const sample = groupItems[0]
    if (!sample) continue
    const readyCount = groupItems.filter((item) =>
      item.status === 'READY' || item.status === 'WAITING_COORDINATION' || item.status === 'READY_TO_SERVE',
    ).length
    groups.push({
      key,
      tableSessionId: sample.tableSessionId,
      accountId: sample.accountId,
      tableName: sample.tableName,
      accountLabel: sample.accountLabel,
      waiterName: sample.waiterName,
      serviceCourse: sample.serviceCourse,
      serviceMode: sample.serviceMode,
      items: groupItems,
      readyCount,
      total: groupItems.length,
      complete: readyCount === groupItems.length && groupItems.length > 0,
    })
  }

  return groups.sort((a, b) => {
    const aWait = Math.max(...a.items.map((item) => elapsedMs(item.readyAt ?? item.sentAt, Date.now())))
    const bWait = Math.max(...b.items.map((item) => elapsedMs(item.readyAt ?? item.sentAt, Date.now())))
    return bWait - aWait
  })
}

export function buildDispatchGroups(items: KitchenItem[]): DispatchGroup[] {
  const map = new Map<string, KitchenItem[]>()
  for (const item of items) {
    if (item.status !== 'READY_TO_SERVE') continue
    const key = `${item.tableId}:${item.serviceCourse}`
    const current = map.get(key) ?? []
    current.push(item)
    map.set(key, current)
  }

  const groups: DispatchGroup[] = []
  for (const [key, groupItems] of map) {
    const sample = groupItems[0]
    if (!sample) continue
    const readyToServeAt = groupItems
      .map((item) => item.readyToServeAt)
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? sample.readyAt ?? sample.sentAt
    groups.push({
      key,
      tableName: sample.tableName,
      accountLabel: sample.accountLabel,
      waiterName: sample.waiterName,
      serviceCourse: sample.serviceCourse,
      items: groupItems,
      readyToServeAt,
    })
  }

  return groups.sort((a, b) => elapsedMs(b.readyToServeAt, Date.now()) - elapsedMs(a.readyToServeAt, Date.now()))
}
