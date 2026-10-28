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

export interface CashSessionWithUsername extends CashSession {
  username: string
}

export interface CashSessionWithSales extends CashSessionWithUsername {
  sales: CashSessionSale[]
}

export interface ClosedCashSessionsRequest {
  from?: string
  to?: string
  cashier_id?: string | number
  differences_only?: boolean
  per_page?: number
  page?: number
}

export interface PaginationInfoDto {
  total: number
  per_page: number
  current_page: number
  last_page: number
}

export interface CashSessionDto {
  id: string
  status: 'OPEN' | 'CLOSING' | 'CLOSED'
  opening_amount: number
  expected_amount: number | null
  counted_amount: number | null
  discrepancy: number | null
  payment_summary: Record<string, number>
  counted_breakdown: Record<string, number>
  opened_at: string
  closed_at: string | null
}

export interface CashSessionWithUsernameDto extends CashSessionDto {
  username: string
}

export interface CashSessionSale {
  id: string
  accountId: string
  tableSessionId: string
  userId: string
  saleNumber: string
  subtotal: number
  taxAmount: number
  discountAmount: number
  discountReason: string | null
  total: number
  status: string
  notes: string | null
  closedAt: string
  createdAt: string
  updatedAt: string
  receiptType: string
  issuedAt: string | null
  cashSessionId: string
  payments: CashSessionPayment[]
}

export interface PaginationInfo {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
}

export interface CashSessionPayment {
  id: string
  saleId: string
  method: string
  amount: number
  reference: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
  accountId: string
  paymentMethodId: string
  receivedAmount: number
  changeAmount: number
  userId: string
  paymentOperationId: string
  paymentMethod: CashSessionPaymentMethod
  operation: CashSessionPaymentOperation
}

export interface CashSessionPaymentMethod {
  id: string
  code: string
  name: string
  icon: string | null
  requiresReference: boolean
  allowsChange: boolean
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  description: string
}

export interface CashSessionPaymentOperation {
  id: string
  idempotencyKey: string
  accountId: string
  userId: string
  appliedAmount: number
  createdAt: string
  updatedAt: string
}

export interface CashSessionWithSalesDto extends CashSessionWithUsernameDto {
  sales: CashSessionSaleDto[]
}

export interface CashSessionSaleDto {
  id: number
  account_id: number
  table_session_id: number
  user_id: number
  sale_number: string
  subtotal: string
  tax_amount: string
  discount_amount: string
  discount_reason: string | null
  total: string
  status: string
  notes: string | null
  closed_at: string
  created_at: string
  updated_at: string
  receipt_type: string
  issued_at: string | null
  cash_session_id: number
  payments: CashSessionPaymentDto[]
}

export interface CashSessionPaymentDto {
  id: number
  sale_id: number
  method: string
  amount: string
  reference: string | null
  notes: string | null
  created_at: string
  updated_at: string
  account_id: number
  payment_method_id: number
  received_amount: string
  change_amount: string
  user_id: number
  payment_operation_id: number
  payment_method: CashSessionPaymentMethodDto
  operation: CashSessionPaymentOperationDto
}

export interface CashSessionPaymentMethodDto {
  id: number
  code: string
  name: string
  icon: string | null
  requires_reference: boolean
  allows_change: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
  description: string
}

export interface CashSessionPaymentOperationDto {
  id: number
  idempotency_key: string
  account_id: number
  user_id: number
  applied_amount: string
  created_at: string
  updated_at: string
}

export interface CashClosingSummary {
  session: CashSession
  paymentSummary: Record<string, number>
  salesTotal: number
  expectedAmount: number
}
