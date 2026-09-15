import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import type { ApiResponse } from '@/types/api.types'
import type { Payment, PaymentMethodRef, PreBill, RegisterPaymentsPayload } from '@/modules/tables/types'

async function getJson<T>(url: string): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url)
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

export const paymentsService = {
  listMethods: (): Promise<PaymentMethodRef[]> =>
    env.useMocks
      ? tablesMockRepository.listPaymentMethods()
      : getJson(API_ENDPOINTS.settings.paymentMethods),

  generatePreBill: (accountId: string): Promise<PreBill> =>
    env.useMocks
      ? tablesMockRepository.generatePreBill(accountId)
      : sendJson('post', `${API_ENDPOINTS.accounts}/${accountId}/pre-bill`),

  register: (payload: RegisterPaymentsPayload): Promise<Payment[]> =>
    env.useMocks
      ? tablesMockRepository.registerPayments(payload)
      : sendJson('post', `${API_ENDPOINTS.accounts}/${payload.accountId}/payments`, payload),
}
