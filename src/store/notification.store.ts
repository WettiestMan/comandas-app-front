import { create } from 'zustand'

export type NotificationType = 'info' | 'success' | 'warning' | 'error'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  message?: string
  createdAt: number
}

interface NotificationState {
  notifications: AppNotification[]
  push: (notification: Omit<AppNotification, 'id' | 'createdAt'>) => void
  dismiss: (id: string) => void
  clear: () => void
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  push: (notification) =>
    set((state) => ({
      notifications: [
        {
          ...notification,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
        },
        ...state.notifications,
      ].slice(0, 20),
    })),
  dismiss: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
  clear: () => set({ notifications: [] }),
}))
