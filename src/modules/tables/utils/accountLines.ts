import type { Account, AccountItemAllocation, Order, OrderItem } from '@/modules/tables/types'
import { money } from '@/modules/tables/utils/formatters'

export interface AccountAssignedLine {
  id: string
  name: string
  quantity: number
  amount: number
}

function activeItem(item: OrderItem | undefined): item is OrderItem {
  return item != undefined && item.status !== 'CANCELLED' && item.status !== 'REJECTED'
}

export function accountAssignedLines(
  accountId: string,
  orders: Order[],
  allocations: AccountItemAllocation[],
): AccountAssignedLine[] {
  const items = orders.flatMap((order) => order.items)

  if (allocations.length > 0) {
    const fromAllocations = allocations.flatMap((allocation) => {
      if (allocation.accountId !== accountId || allocation.quantity <= 0) return []
      const item = items.find((row) => row.id === allocation.orderItemId)
      if (!activeItem(item)) return []
      return [
        {
          id: `${allocation.id}:${item.id}`,
          name: item.productName,
          quantity: allocation.quantity,
          amount: allocation.amount,
        },
      ]
    })
    const allocatedIds = new Set(allocations.map((allocation) => allocation.orderItemId))
    const extras = items
      .filter((item) => item.accountId === accountId && !allocatedIds.has(item.id) && activeItem(item))
      .map((item) => ({
        id: item.id,
        name: item.productName,
        quantity: item.quantity,
        amount: item.lineTotal,
      }))
    return [...fromAllocations, ...extras]
  }

  return items
    .filter((item) => item.accountId === accountId && activeItem(item))
    .map((item) => ({
      id: item.id,
      name: item.productName,
      quantity: item.quantity,
      amount: item.lineTotal,
    }))
}

export function accountUnitCount(
  accountId: string,
  orders: Order[],
  allocations: AccountItemAllocation[],
): number {
  return accountAssignedLines(accountId, orders, allocations).reduce((sum, line) => sum + line.quantity, 0)
}

export function sourceAllocationForItem(
  item: OrderItem,
  allocations: AccountItemAllocation[],
): AccountItemAllocation | null {
  const rows = allocations.filter((allocation) => allocation.orderItemId === item.id && allocation.quantity > 0)
  return rows.find((row) => row.accountId === item.accountId) ?? rows[0] ?? null
}

export function movableQuantity(item: OrderItem, allocations: AccountItemAllocation[]): number {
  const source = sourceAllocationForItem(item, allocations)
  const qty = source?.quantity ?? item.quantity
  return Math.max(1, Math.round(qty))
}

export function moveAmountForQuantity(item: OrderItem, allocations: AccountItemAllocation[], quantity: number): number {
  const source = sourceAllocationForItem(item, allocations)
  if (source && source.quantity > 0) {
    return money((source.amount / source.quantity) * quantity)
  }
  return money(item.unitPrice * quantity)
}

export function itemAccountLabel(
  item: OrderItem,
  accounts: Account[],
  allocations: AccountItemAllocation[],
): string {
  const rows = allocations.filter((allocation) => allocation.orderItemId === item.id && allocation.quantity > 0)
  if (rows.length === 0) {
    return accounts.find((account) => account.id === item.accountId)?.name ?? ''
  }
  return rows
    .map((row) => {
      const name = accounts.find((account) => account.id === row.accountId)?.name ?? 'Cuenta'
      return rows.length > 1 ? `${row.quantity} ${name}` : name
    })
    .join(' · ')
}
