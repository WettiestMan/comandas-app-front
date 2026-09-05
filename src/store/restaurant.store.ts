import { create } from 'zustand'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { storageService } from '@/services/storage/storage.service'

interface RestaurantState {
  restaurantId: string | null
  branchId: string | null
  setRestaurantContext: (restaurantId: string, branchId: string) => void
  clearRestaurantContext: () => void
}

export const useRestaurantStore = create<RestaurantState>((set) => ({
  restaurantId: storageService.getItem(STORAGE_KEYS.restaurantId),
  branchId: storageService.getItem(STORAGE_KEYS.branchId),
  setRestaurantContext: (restaurantId, branchId) => {
    storageService.setItem(STORAGE_KEYS.restaurantId, restaurantId)
    storageService.setItem(STORAGE_KEYS.branchId, branchId)
    set({ restaurantId, branchId })
  },
  clearRestaurantContext: () => {
    storageService.removeItem(STORAGE_KEYS.restaurantId)
    storageService.removeItem(STORAGE_KEYS.branchId)
    set({ restaurantId: null, branchId: null })
  },
}))
