import { create } from 'zustand'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { localStorageService } from '@/services/storage/storage.service'

interface RestaurantState {
  restaurantId: string | null
  branchId: string | null
  setRestaurantContext: (restaurantId: string, branchId: string) => void
  clearRestaurantContext: () => void
}

export const useRestaurantStore = create<RestaurantState>((set) => ({
  restaurantId: localStorageService.getItem(STORAGE_KEYS.restaurantId),
  branchId: localStorageService.getItem(STORAGE_KEYS.branchId),
  setRestaurantContext: (restaurantId, branchId) => {
    localStorageService.setItem(STORAGE_KEYS.restaurantId, restaurantId)
    localStorageService.setItem(STORAGE_KEYS.branchId, branchId)
    set({ restaurantId, branchId })
  },
  clearRestaurantContext: () => {
    localStorageService.removeItem(STORAGE_KEYS.restaurantId)
    localStorageService.removeItem(STORAGE_KEYS.branchId)
    set({ restaurantId: null, branchId: null })
  },
}))
