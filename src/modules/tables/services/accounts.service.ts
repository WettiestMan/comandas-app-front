import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import { mapAccount } from '@/modules/tables/services/tables.mapper'
import type { ApiResponse } from '@/types/api.types'
import type { Account, CreateAccountPayload, SplitAccountPayload } from '@/modules/tables/types'

async function sendJson<T>(method: 'post' | 'put' | 'patch' | 'delete', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

function toCreateAccountDto(payload: CreateAccountPayload): Record<string, unknown> {
  return {
    session_id: payload.sessionId,
    name: payload.name,
    diner_count: payload.dinerCount,
    assigned_diner_ids: payload.assignedDinerIds ?? [],
  }
}

function toSplitDto(payload: SplitAccountPayload): Record<string, unknown> {
  if (payload.strategy === 'BY_PRODUCTS') {
    return {
      strategy: 'BY_PRODUCTS',
      targets: payload.targets.map((target) => ({
        account_id: target.accountId ?? null,
        name: target.name,
        diner_count: target.dinerCount,
        allocations: target.allocations.map((allocation) => ({
          order_item_id: allocation.orderItemId,
          quantity: allocation.quantity,
          amount: allocation.amount,
        })),
      })),
    }
  }
  if (payload.strategy === 'BY_AMOUNT') {
    return {
      strategy: 'BY_AMOUNT',
      targets: payload.targets.map((target) => ({
        name: target.name,
        diner_count: target.dinerCount,
        amount: target.amount,
      })),
    }
  }
  return {
    strategy: 'EQUAL_PARTS',
    parts: payload.parts,
  }
}

export interface MoveOrderItemPayload {
  orderItemId: string
  toAccountId: string
  quantity?: number
  sourceAccountId?: string
  amount?: number
}

export const accountsService = {
  create: (payload: CreateAccountPayload): Promise<Account> =>
    env.useMocks
      ? tablesMockRepository.createAccount(payload)
      : sendJson('post', API_ENDPOINTS.accounts, toCreateAccountDto(payload)).then(mapAccount),

  split: (payload: SplitAccountPayload): Promise<Account[]> =>
    env.useMocks
      ? tablesMockRepository.splitAccount(payload)
      : sendJson<unknown>('post', `${API_ENDPOINTS.accounts}/${payload.sourceAccountId}/split`, toSplitDto(payload)).then(
          (data) => (Array.isArray(data) ? data.map(mapAccount) : []),
        ),

  discard: (accountId: string): Promise<Account> =>
    env.useMocks
      ? tablesMockRepository.discardAccount(accountId)
      : sendJson('delete', `${API_ENDPOINTS.accounts}/${accountId}`).then(mapAccount),

  moveItem: (payload: MoveOrderItemPayload): Promise<void> => {
    const quantity = payload.quantity
    const sourceAccountId = payload.sourceAccountId
    const partial = Boolean(
      quantity &&
        sourceAccountId &&
        quantity > 0 &&
        sourceAccountId !== payload.toAccountId,
    )

    if (env.useMocks) {
      return tablesMockRepository.moveItem(payload.orderItemId, payload.toAccountId, quantity)
    }

    if (partial && sourceAccountId && quantity && quantity > 0) {
      return sendJson('post', `${API_ENDPOINTS.accounts}/${sourceAccountId}/split`, toSplitDto({
        strategy: 'BY_PRODUCTS',
        sourceAccountId,
        targets: [
          {
            accountId: payload.toAccountId,
            allocations: [{ orderItemId: payload.orderItemId, quantity, amount: payload.amount }],
          },
        ],
      }))
    }

    return sendJson('post', `${API_ENDPOINTS.accounts}/${payload.toAccountId}/items`, {
      order_item_id: payload.orderItemId,
      ...(quantity ? { quantity } : {}),
    })
  },
}
