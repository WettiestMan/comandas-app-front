import { SEMAPHORE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { KitchenItem, SemaphoreTone } from '@/modules/kitchen/types/kitchen.types'

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0')
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${pad2(minutes)}:${pad2(seconds)}`
}

export function elapsedMs(fromIso: string | null | undefined, now: number): number {
  if (!fromIso) return 0
  const started = new Date(fromIso).getTime()
  if (Number.isNaN(started)) return 0
  return Math.max(0, now - started)
}

export function elapsedSeconds(fromIso: string | null | undefined, now: number): number {
  return Math.floor(elapsedMs(fromIso, now) / 1000)
}

export function targetSeconds(item: KitchenItem): number {
  return Math.max(1, item.preparationTimeMinutes) * 60
}

export function preparationElapsedSeconds(item: KitchenItem, now: number): number {
  return elapsedSeconds(item.preparationStartedAt, now)
}

export function waitBeforePrepSeconds(item: KitchenItem): number {
  if (!item.preparationStartedAt) return elapsedSeconds(item.sentAt, Date.now())
  return elapsedSeconds(item.sentAt, new Date(item.preparationStartedAt).getTime())
}

export function remainingSeconds(item: KitchenItem, now: number): number {
  return Math.max(0, targetSeconds(item) - preparationElapsedSeconds(item, now))
}

export function semaphoreTone(item: KitchenItem, now: number): SemaphoreTone {
  if (item.status !== 'IN_PREPARATION' || !item.preparationStartedAt) {
    return 'NORMAL'
  }
  const ratio = preparationElapsedSeconds(item, now) / targetSeconds(item)
  const warning = (item.warningPercent || 70) / 100
  const delayed = (item.delayPercent || 100) / 100
  if (ratio > delayed) return 'DELAYED'
  if (ratio > warning) return 'WARNING'
  return 'NORMAL'
}

export function semaphoreLabel(tone: SemaphoreTone): string {
  return SEMAPHORE_LABELS[tone]
}

export function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
  }
  return `${pad2(minutes)}:${pad2(seconds)}`
}

export function isDelayedItem(item: KitchenItem, now: number): boolean {
  return semaphoreTone(item, now) === 'DELAYED'
}

const MAX_STATION_ELAPSED_MS = 24 * 60 * 60 * 1000

export function stationElapsedMs(items: KitchenItem[], now: number, dispatched = false): number {
  let oldest = Number.POSITIVE_INFINITY
  for (const item of items) {
    const iso = dispatched ? item.servedAt ?? item.readyToServeAt ?? item.sentAt : item.sentAt
    const started = iso ? new Date(iso).getTime() : Number.NaN
    if (!Number.isFinite(started) || started <= 0) continue
    const delta = now - started
    if (delta < 0 || delta > MAX_STATION_ELAPSED_MS) continue
    if (started < oldest) oldest = started
  }
  if (!Number.isFinite(oldest)) return 0
  return Math.max(0, now - oldest)
}
