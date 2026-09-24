export const TABLE_STATUSES = ['AVAILABLE', 'OCCUPIED', 'PAYMENT_PENDING', 'OUT_OF_SERVICE'] as const

export type TableStatus = (typeof TABLE_STATUSES)[number]

export const TABLE_STATUS_FILTERS = ['ALL', ...TABLE_STATUSES] as const

export type TableStatusFilter = (typeof TABLE_STATUS_FILTERS)[number]

export interface FloorWaiter {
  id: string
  name: string
}

export interface Table {
  id: string
  code: string
  name: string
  capacity: number
  status: TableStatus
  isActive: boolean
  occupiedSince: string | null
  dinerCount: number | null
  waiterName: string | null
  waiterId: string | null
  currentSessionId: string | null
  pendingBalance: number
  readyToServeQty: number
  pendingPrepQty: number
  waitingReleaseQty: number
  preparingQty: number
}

export type TableSessionStatus = 'OPEN' | 'CLOSED'

export interface TableSession {
  id: string
  tableId: string
  waiterId: string
  waiterName: string
  dinerCount: number
  notes: string
  serviceMode: 'AS_READY' | 'COORDINATED'
  openedAt: string
  closedAt: string | null
  status: TableSessionStatus
  commandCount: number
  consumedTotal: number
}

export interface Diner {
  id: string
  sessionId: string
  name: string
  accountId: string | null
}

export interface OpenTablePayload {
  tableId: string
  dinerCount: number
  waiterId: string
  waiterName: string
  notes?: string
  serviceMode: 'AS_READY' | 'COORDINATED'
}

export interface CloseTableResult {
  session: TableSession
  table: Table
}
