import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import { mapCatalog, mapOrder, mapOrderItem } from '@/modules/tables/services/tables.mapper'
import type { ApiResponse } from '@/types/api.types'
import type {
  AddOrderItemPayload,
  CancelOrderItemPayload,
  Order,
  OrderItem,
  ProductCatalog,
  SendOrderPayload,
  UpdateDraftPayload,
  UpdateOrderItemPayload,
} from '@/modules/tables/types'

async function getJson<T>(url: string): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url)
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

async function sendDelete(url: string): Promise<void> {
  await httpClient.delete(url)
}

function toAddItemDto(payload: AddOrderItemPayload): Record<string, unknown> {
  return {
    account_id: payload.accountId,
    product_id: payload.productId,
    quantity: payload.quantity,
    modifiers: payload.modifiers.map((modifier) => ({
      group_id: modifier.groupId,
      group_name: modifier.groupName,
      option_id: modifier.optionId,
      option_name: modifier.optionName,
      price_delta: modifier.priceDelta,
    })),
    removed_ingredients: payload.removedIngredients,
    allergen_ids: payload.allergenIds,
    allergen_acknowledged: payload.allergenAcknowledged ?? false,
    notes: payload.notes ?? '',
  }
}

function toUpdateItemDto(payload: UpdateOrderItemPayload): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (payload.quantity !== undefined) body.quantity = payload.quantity
  if (payload.modifiers) {
    body.modifiers = payload.modifiers.map((modifier) => ({
      group_id: modifier.groupId,
      group_name: modifier.groupName,
      option_id: modifier.optionId,
      option_name: modifier.optionName,
      price_delta: modifier.priceDelta,
    }))
  }
  if (payload.removedIngredients) body.removed_ingredients = payload.removedIngredients
  if (payload.allergenIds) body.allergen_ids = payload.allergenIds
  if (payload.allergenAcknowledged !== undefined) body.allergen_acknowledged = payload.allergenAcknowledged
  if (payload.notes !== undefined) body.notes = payload.notes
  if (payload.accountId) body.account_id = payload.accountId
  return body
}

export const ordersService = {
  getCatalog: async (): Promise<ProductCatalog> =>
    env.useMocks ? tablesMockRepository.getCatalog() : mapCatalog(await getJson(API_ENDPOINTS.catalog)),

  getOrCreateDraft: async (sessionId: string): Promise<Order> =>
    env.useMocks
      ? tablesMockRepository.getOrCreateDraft(sessionId)
      : mapOrder(await sendJson('post', `${API_ENDPOINTS.orders}/drafts`, { session_id: sessionId })),

  addItem: async (payload: AddOrderItemPayload): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.addItem(payload)
      : mapOrderItem(await sendJson('post', `${API_ENDPOINTS.orders}/${payload.orderId}/items`, toAddItemDto(payload))),

  updateItem: async (itemId: string, payload: UpdateOrderItemPayload): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.updateItem(itemId, payload)
      : mapOrderItem(await sendJson('patch', `${API_ENDPOINTS.orderItems}/${itemId}`, toUpdateItemDto(payload))),

  removeItem: (itemId: string): Promise<void> =>
    env.useMocks ? tablesMockRepository.removeItem(itemId) : sendDelete(`${API_ENDPOINTS.orderItems}/${itemId}`),

  updateDraft: async (orderId: string, payload: UpdateDraftPayload): Promise<Order> =>
    env.useMocks
      ? tablesMockRepository.updateDraft(orderId, payload)
      : mapOrder(await sendJson('patch', `${API_ENDPOINTS.orders}/${orderId}`, { service_mode: payload.serviceMode })),

  send: async (orderId: string, payload?: SendOrderPayload): Promise<Order> =>
    env.useMocks
      ? tablesMockRepository.sendOrder(orderId, payload)
      : mapOrder(
          await sendJson(
            'post',
            `${API_ENDPOINTS.orders}/${orderId}/send`,
            payload?.serviceMode ? { service_mode: payload.serviceMode } : {},
          ),
        ),

  cancelItem: async (payload: CancelOrderItemPayload): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.cancelItem(payload)
      : mapOrderItem(
          await sendJson('post', `${API_ENDPOINTS.orderItems}/${payload.itemId}/cancel`, {
            reason_id: payload.reasonId,
            note: payload.note,
          }),
        ),

  markItemServed: async (itemId: string, quantity?: number): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.markItemServed(itemId)
      : mapOrderItem(await sendJson('post', `${API_ENDPOINTS.orderItems}/${itemId}/serve`, quantity ? { quantity } : undefined)),
}
