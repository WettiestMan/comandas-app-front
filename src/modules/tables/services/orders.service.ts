import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import type { ApiResponse } from '@/types/api.types'
import type {
  AddOrderItemPayload,
  CancelOrderItemPayload,
  Order,
  OrderItem,
  ProductCatalog,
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

export const ordersService = {
  getCatalog: (): Promise<ProductCatalog> =>
    env.useMocks ? tablesMockRepository.getCatalog() : getJson(API_ENDPOINTS.catalog),

  getOrCreateDraft: (sessionId: string): Promise<Order> =>
    env.useMocks
      ? tablesMockRepository.getOrCreateDraft(sessionId)
      : sendJson('post', `${API_ENDPOINTS.orders}/drafts`, { sessionId }),

  addItem: (payload: AddOrderItemPayload): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.addItem(payload)
      : sendJson('post', `${API_ENDPOINTS.orders}/${payload.orderId}/items`, payload),

  updateItem: (itemId: string, payload: UpdateOrderItemPayload): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.updateItem(itemId, payload)
      : sendJson('patch', `${API_ENDPOINTS.orderItems}/${itemId}`, payload),

  removeItem: (itemId: string): Promise<void> =>
    env.useMocks ? tablesMockRepository.removeItem(itemId) : sendDelete(`${API_ENDPOINTS.orderItems}/${itemId}`),

  send: (orderId: string): Promise<Order> =>
    env.useMocks
      ? tablesMockRepository.sendOrder(orderId)
      : sendJson('post', `${API_ENDPOINTS.orders}/${orderId}/send`),

  cancelItem: (payload: CancelOrderItemPayload): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.cancelItem(payload)
      : sendJson('post', `${API_ENDPOINTS.orderItems}/${payload.itemId}/cancel`, payload),

  markItemServed: (itemId: string): Promise<OrderItem> =>
    env.useMocks
      ? tablesMockRepository.markItemServed(itemId)
      : sendJson('post', `${API_ENDPOINTS.orderItems}/${itemId}/serve`),
}
