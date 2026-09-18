import { create } from 'zustand'
import type { KitchenToast, ServiceCourse } from '@/modules/kitchen/types/kitchen.types'

interface KitchenUiState {
  areaId: string | 'all'
  boardTab: 'PENDING' | 'IN_PREPARATION' | 'READY'
  boardView: 'active' | 'dispatched'
  coordinationCourse: ServiceCourse | 'all'
  selectedItemId: string | null
  fullscreen: boolean
  toasts: KitchenToast[]
  setAreaId: (areaId: string | 'all') => void
  setBoardTab: (tab: KitchenUiState['boardTab']) => void
  setBoardView: (view: KitchenUiState['boardView']) => void
  setCoordinationCourse: (course: ServiceCourse | 'all') => void
  setSelectedItemId: (id: string | null) => void
  toggleFullscreen: () => void
  pushToast: (toast: Omit<KitchenToast, 'id' | 'createdAt'>) => void
  dismissToast: (id: string) => void
}

export const useKitchenUiStore = create<KitchenUiState>((set) => ({
  areaId: 'all',
  boardTab: 'PENDING',
  boardView: 'active',
  coordinationCourse: 'all',
  selectedItemId: null,
  fullscreen: false,
  toasts: [],
  setAreaId: (areaId) => set({ areaId }),
  setBoardTab: (boardTab) => set({ boardTab }),
  setBoardView: (boardView) => set({ boardView }),
  setCoordinationCourse: (coordinationCourse) => set({ coordinationCourse }),
  setSelectedItemId: (selectedItemId) => set({ selectedItemId }),
  toggleFullscreen: () => set((state) => ({ fullscreen: !state.fullscreen })),
  pushToast: (toast) =>
    set((state) => ({
      toasts: [{ ...toast, id: `toast-${Date.now()}`, createdAt: Date.now() }, ...state.toasts].slice(0, 5),
    })),
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}))
