import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import type { ApiResponse } from '@/types/api.types'
import type { Account, CreateAccountPayload, SplitAccountPayload } from '@/modules/tables/types'

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

export const accountsService = {
  create: (payload: CreateAccountPayload): Promise<Account> =>
    env.useMocks
      ? tablesMockRepository.createAccount(payload)
      : sendJson('post', API_ENDPOINTS.accounts, payload),

  split: (payload: SplitAccountPayload): Promise<Account[]> =>
    env.useMocks
      ? tablesMockRepository.splitAccount(payload)
      : sendJson('post', `${API_ENDPOINTS.accounts}/${payload.sourceAccountId}/split`, payload),

  moveItem: (orderItemId: string, toAccountId: string): Promise<void> =>
    env.useMocks
      ? tablesMockRepository.moveItem(orderItemId, toAccountId)
      : sendJson('post', `${API_ENDPOINTS.accounts}/${toAccountId}/items`, { orderItemId }),
}
