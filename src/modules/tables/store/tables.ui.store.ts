import { create } from 'zustand'
import type { TableStatusFilter } from '@/modules/tables/types'

interface TablesUiState {
  statusFilter: TableStatusFilter
  selectedTableId: string | null
  selectedAccountId: string | null
  setStatusFilter: (filter: TableStatusFilter) => void
  setSelectedTableId: (id: string | null) => void
  setSelectedAccountId: (id: string | null) => void
  resetSelection: () => void
}

export const useTablesUiStore = create<TablesUiState>((set) => ({
  statusFilter: 'ALL',
  selectedTableId: null,
  selectedAccountId: null,
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setSelectedTableId: (selectedTableId) => set({ selectedTableId }),
  setSelectedAccountId: (selectedAccountId) => set({ selectedAccountId }),
  resetSelection: () => set({ selectedTableId: null, selectedAccountId: null }),
}))
