import { useSyncExternalStore } from 'react'

let now = Date.now()
const listeners = new Set<() => void>()
let intervalId: number | null = null

function emit(): void {
  now = Date.now()
  listeners.forEach((listener) => listener())
}

function ensureClock(): void {
  if (intervalId !== null || typeof window === 'undefined') return
  intervalId = window.setInterval(emit, 1000)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  ensureClock()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && intervalId !== null) {
      window.clearInterval(intervalId)
      intervalId = null
    }
  }
}

export function getKitchenNow(): number {
  return now
}

/** Shared 1s ticker. Kitchen items subscribe; the board does not. */
export function useKitchenNow(): number {
  return useSyncExternalStore(subscribe, getKitchenNow, getKitchenNow)
}
