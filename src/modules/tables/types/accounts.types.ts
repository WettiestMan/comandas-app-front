export const ACCOUNT_STATUSES = ['OPEN', 'PARTIALLY_PAID', 'PAID', 'CANCELLED'] as const

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number]

export interface Account {
  id: string
  sessionId: string
  tableId: string
  name: string
  dinerCount: number
  assignedDinerIds: string[]
  status: AccountStatus
  subtotal: number
  taxAmount: number
  serviceCharge: number
  total: number
  paidAmount: number
  pendingBalance: number
  isGeneral: boolean
}

export interface CreateAccountPayload {
  sessionId: string
  name: string
  dinerCount: number
  assignedDinerIds?: string[]
}

export interface AccountItemAllocation {
  id: string
  accountId: string
  orderItemId: string
  quantity: number
  amount: number
}

export const SPLIT_STRATEGIES = ['BY_PRODUCTS', 'BY_AMOUNT', 'EQUAL_PARTS'] as const

export type SplitStrategy = (typeof SPLIT_STRATEGIES)[number]

export interface SplitByProductsPayload {
  strategy: 'BY_PRODUCTS'
  sourceAccountId: string
  targets: Array<{
    accountId?: string
    name?: string
    dinerCount?: number
    allocations: Array<{ orderItemId: string; quantity?: number; amount?: number }>
  }>
}

export interface SplitByAmountPayload {
  strategy: 'BY_AMOUNT'
  sourceAccountId: string
  targets: Array<{
    name: string
    dinerCount: number
    amount: number
  }>
}

export interface SplitEqualPartsPayload {
  strategy: 'EQUAL_PARTS'
  sourceAccountId: string
  parts: number
}

export type SplitAccountPayload = SplitByProductsPayload | SplitByAmountPayload | SplitEqualPartsPayload
