import type { StorageKey } from '@/constants/storageKeys'

export const storageService = {
  getItem(key: StorageKey): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },

  setItem(key: StorageKey, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Ignore quota / private mode errors in Phase 1.
    }
  },

  removeItem(key: StorageKey): void {
    try {
      localStorage.removeItem(key)
    } catch {
      // Ignore storage access errors.
    }
  },

  getJSON<T>(key: StorageKey): T | null {
    const raw = this.getItem(key)
    if (!raw) {
      return null
    }

    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  },

  setJSON(key: StorageKey, value: unknown): void {
    this.setItem(key, JSON.stringify(value))
  },
}
