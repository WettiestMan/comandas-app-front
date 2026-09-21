import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { settingsService } from '@/modules/settings/services/settings.service'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import { mapPayment, mapPreBill } from '@/modules/tables/services/tables.mapper'
import type { ApiResponse } from '@/types/api.types'
import type { Payment, PaymentMethodRef, PreBill, Receipt, RegisterPaymentsPayload } from '@/modules/tables/types'

async function sendJson<T>(method: 'get' | 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

export const paymentsService = {
  listMethods: async (): Promise<PaymentMethodRef[]> => {
    if (env.useMocks) {
      return tablesMockRepository.listPaymentMethods()
    }

    const methods = await settingsService.listPaymentMethods()
    return methods
      .filter((method) => method.isActive)
      .map((method) => ({
        id: method.id,
        code: method.code,
        name: method.name,
        description: method.description,
        requiresReference: method.requiresReference,
        allowsChange: method.allowsChange,
      }))
  },

  generatePreBill: async (accountId: string): Promise<PreBill> =>
    env.useMocks
      ? tablesMockRepository.generatePreBill(accountId)
      : mapPreBill(await sendJson('post', `${API_ENDPOINTS.accounts}/${accountId}/pre-bill`)),

  register: async (payload: RegisterPaymentsPayload): Promise<Payment[]> => {
    if (env.useMocks) {
      return tablesMockRepository.registerPayments(payload)
    }

    const data = await sendJson<unknown>(
      'post',
      `${API_ENDPOINTS.accounts}/${payload.accountId}/payments`,
      {
        lines: payload.lines.map((line) => ({
          payment_method_id: line.paymentMethodId,
          amount: line.amount,
          received_amount: line.receivedAmount,
          reference: line.reference ?? null,
        })),
        idempotency_key: payload.idempotencyKey,
      },
    )
    return Array.isArray(data) ? data.map(mapPayment) : []
  },

  receipt: async (accountId: string): Promise<Receipt> => {
    const receipt = await sendJson<{
      id: string; number: string; type: string; issued_at: string; cashier: string | null; table_code: string | null
      subtotal: number; tax_amount: number; total: number
      items: Array<{ name: string; quantity: number; unit_price: number; total: number }>
      payments: Array<{ method: string; amount: number; received_amount: number; change_amount: number; reference: string | null }>
    }>('get', `${API_ENDPOINTS.accounts}/${accountId}/receipt`)
    return {
      id: String(receipt.id), number: receipt.number, type: receipt.type, issuedAt: receipt.issued_at,
      cashier: receipt.cashier, tableCode: receipt.table_code, subtotal: Number(receipt.subtotal),
      taxAmount: Number(receipt.tax_amount), total: Number(receipt.total),
      items: receipt.items.map((item) => ({ name: item.name, quantity: Number(item.quantity), unitPrice: Number(item.unit_price), total: Number(item.total) })),
      payments: receipt.payments.map((payment) => ({ method: payment.method, amount: Number(payment.amount), receivedAmount: Number(payment.received_amount), changeAmount: Number(payment.change_amount), reference: payment.reference })),
    }
  },
}
