import { create } from 'zustand'
import type { TableStatusFilter } from '@/modules/tables/types'

interface TablesUiState {
  statusFilter: TableStatusFilter
  selectedTableId: string | null
  selectedAccountId: string | null
  mineOnly: boolean
  setStatusFilter: (filter: TableStatusFilter) => void
  setSelectedTableId: (id: string | null) => void
  setSelectedAccountId: (id: string | null) => void
  setMineOnly: (value: boolean) => void
  resetSelection: () => void
}

export const useTablesUiStore = create<TablesUiState>((set) => ({
  statusFilter: 'ALL',
  selectedTableId: null,
  selectedAccountId: null,
  mineOnly: false,
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setSelectedTableId: (selectedTableId) => set({ selectedTableId }),
  setSelectedAccountId: (selectedAccountId) => set({ selectedAccountId }),
  setMineOnly: (mineOnly) => set({ mineOnly }),
  resetSelection: () => set({ selectedTableId: null, selectedAccountId: null }),
}))
