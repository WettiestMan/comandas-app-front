import type {
  CashSession,
  CashSessionDto,
  CashSessionPayment,
  CashSessionPaymentDto,
  CashSessionPaymentMethod,
  CashSessionPaymentMethodDto,
  CashSessionPaymentOperation,
  CashSessionPaymentOperationDto,
  CashSessionSale,
  CashSessionSaleDto,
  CashSessionWithSales,
  CashSessionWithSalesDto,
  CashSessionWithUsername,
  CashSessionWithUsernameDto,
  PaginationInfo,
  PaginationInfoDto,
} from '@/modules/cash-register/types/cash-register.types'

export function mapCashSession(dto: CashSessionDto): CashSession {
  return {
    id: String(dto.id),
    status: dto.status,
    openingAmount: Number(dto.opening_amount),
    expectedAmount: dto.expected_amount === null ? null : Number(dto.expected_amount),
    countedAmount: dto.counted_amount === null ? null : Number(dto.counted_amount),
    discrepancy: dto.discrepancy === null ? null : Number(dto.discrepancy),
    paymentSummary: dto.payment_summary ?? {},
    countedBreakdown: dto.counted_breakdown ?? {},
    openedAt: dto.opened_at,
    closedAt: dto.closed_at,
  }
}
export function mapCashSessionWithUser(dto: CashSessionWithUsernameDto): CashSessionWithUsername {
  return {
    id: String(dto.id),
    status: dto.status,
    username: dto.username,
    openingAmount: Number(dto.opening_amount),
    expectedAmount: dto.expected_amount === null ? null : Number(dto.expected_amount),
    countedAmount: dto.counted_amount === null ? null : Number(dto.counted_amount),
    discrepancy: dto.discrepancy === null ? null : Number(dto.discrepancy),
    paymentSummary: dto.payment_summary ?? {},
    countedBreakdown: dto.counted_breakdown ?? {},
    openedAt: dto.opened_at,
    closedAt: dto.closed_at,
  }
}

export function mapPaginationInfo(dto: PaginationInfoDto): PaginationInfo {
  return {
    total: dto.total,
    perPage: dto.per_page,
    currentPage: dto.current_page,
    lastPage: dto.last_page,
  }
}

export function mapCashSessionWithSales(dto: CashSessionWithSalesDto): CashSessionWithSales {
  return {
    ...mapCashSessionWithUser(dto),
    sales: dto.sales.map(mapCashSessionSale),
  }
}

export function mapCashSessionSale(dto: CashSessionSaleDto): CashSessionSale {
  return {
    id: String(dto.id),
    accountId: String(dto.account_id),
    tableSessionId: String(dto.table_session_id),
    userId: String(dto.user_id),
    saleNumber: dto.sale_number,
    subtotal: Number(dto.subtotal),
    taxAmount: Number(dto.tax_amount),
    discountAmount: Number(dto.discount_amount),
    discountReason: dto.discount_reason,
    total: Number(dto.total),
    status: dto.status,
    notes: dto.notes,
    closedAt: dto.closed_at,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    receiptType: dto.receipt_type,
    issuedAt: dto.issued_at,
    cashSessionId: String(dto.cash_session_id),
    payments: dto.payments.map(mapCashSessionPayment),
  }
}

export function mapCashSessionPayment(dto: CashSessionPaymentDto): CashSessionPayment {
  return {
    id: String(dto.id),
    saleId: String(dto.sale_id),
    method: dto.method,
    amount: Number(dto.amount),
    reference: dto.reference,
    notes: dto.notes,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    accountId: String(dto.account_id),
    paymentMethodId: String(dto.payment_method_id),
    receivedAmount: Number(dto.received_amount),
    changeAmount: Number(dto.change_amount),
    userId: String(dto.user_id),
    paymentOperationId: String(dto.payment_operation_id),
    paymentMethod: mapCashSessionPaymentMethod(dto.payment_method),
    operation: mapCashSessionPaymentOperation(dto.operation),
  }
}

export function mapCashSessionPaymentMethod(dto: CashSessionPaymentMethodDto): CashSessionPaymentMethod {
  return {
    id: String(dto.id),
    code: dto.code,
    name: dto.name,
    icon: dto.icon,
    requiresReference: dto.requires_reference,
    allowsChange: dto.allows_change,
    isActive: dto.is_active,
    sortOrder: dto.sort_order,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    description: dto.description,
  }
}

export function mapCashSessionPaymentOperation(dto: CashSessionPaymentOperationDto): CashSessionPaymentOperation {
  return {
    id: String(dto.id),
    idempotencyKey: dto.idempotency_key,
    accountId: String(dto.account_id),
    userId: String(dto.user_id),
    appliedAmount: Number(dto.applied_amount),
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  }
}
