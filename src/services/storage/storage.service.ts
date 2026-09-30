import type { StorageKey } from '@/constants/storageKeys'

function createStorageService(storageType: 'local' | 'session') {
  const getStorage = (): Storage =>
    storageType === 'local' ? globalThis.localStorage : globalThis.sessionStorage

  const service = {
    getItem(key: StorageKey): string | null {
      try {
        return getStorage().getItem(key)
      } catch {
        return null
      }
    },

    setItem(key: StorageKey, value: string): void {
      try {
        getStorage().setItem(key, value)
      } catch {
        // Ignore quota / private mode errors.
      }
    },

    removeItem(key: StorageKey): void {
      try {
        getStorage().removeItem(key)
      } catch {
        // Ignore storage access errors.
      }
    },

    getJSON<T>(key: StorageKey): T | null {
      const raw = service.getItem(key)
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
      service.setItem(key, JSON.stringify(value))
    },
  }

  return service
}

export const localStorageService = createStorageService('local')
export const sessionStorageService = createStorageService('session')
