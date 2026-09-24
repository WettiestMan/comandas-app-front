import { create } from 'zustand'

interface AppState {
  sidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  // Mobile-first: the sidebar is an off-canvas drawer, closed by default, and
  // toggled via the Navbar's hamburger button. Desktop shows it permanently
  // regardless of this flag (see `.ds-sidebar` media query in design-system.css).
  sidebarOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}))
