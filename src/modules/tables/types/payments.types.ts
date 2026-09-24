export interface PaymentMethodRef {
  id: string
  code: string
  name: string
  description: string
  requiresReference: boolean
  allowsChange: boolean
}

export interface Payment {
  id: string
  accountId: string
  paymentMethodId: string
  paymentMethodName: string
  amount: number
  receivedAmount: number
  changeAmount: number
  reference: string | null
  userName: string | null
  createdAt: string
}

export interface PaymentLinePayload {
  paymentMethodId: string
  amount: number
  receivedAmount?: number
  reference?: string
}

export interface RegisterPaymentsPayload {
  accountId: string
  lines: PaymentLinePayload[]
  idempotencyKey?: string
}

export interface Receipt {
  id: string
  number: string
  type: string
  issuedAt: string
  cashier: string | null
  tableCode: string | null
  subtotal: number
  taxAmount: number
  total: number
  items: Array<{ name: string; quantity: number; unitPrice: number; total: number }>
  payments: Array<{ method: string; amount: number; receivedAmount: number; changeAmount: number; reference: string | null }>
}

export interface PreBill {
  accountId: string
  accountName: string
  tableCode: string
  dinerCount: number
  items: Array<{
    orderItemId: string
    name: string
    quantity: number
    unitPrice: number
    lineTotal: number
    modifiers: string[]
  }>
  subtotal: number
  taxPercent: number
  taxAmount: number
  includeTaxInPrices: boolean
  serviceChargePercent: number
  serviceCharge: number
  total: number
  paidAmount: number
  pendingBalance: number
  generatedAt: string
}
