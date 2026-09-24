import type { Account, AccountItemAllocation } from './accounts.types'
import type { Order } from './orders.types'
import type { Payment } from './payments.types'
import type { Diner, Table, TableSession } from './tables.types'

export interface TableServiceSnapshot {
  table: Table
  session: TableSession | null
  diners: Diner[]
  accounts: Account[]
  allocations: AccountItemAllocation[]
  orders: Order[]
  payments: Payment[]
  taxPercent: number
  includeTaxInPrices: boolean
  serviceChargePercent: number
}
