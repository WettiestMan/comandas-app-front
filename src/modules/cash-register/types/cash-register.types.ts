export interface CashSession {
  id: string
  status: 'OPEN' | 'CLOSING' | 'CLOSED'
  openingAmount: number
  expectedAmount: number | null
  countedAmount: number | null
  discrepancy: number | null
  paymentSummary: Record<string, number>
  countedBreakdown: Record<string, number>
  openedAt: string
  closedAt: string | null
}

export interface CashClosingSummary {
  session: CashSession
  paymentSummary: Record<string, number>
  salesTotal: number
  expectedAmount: number
}
