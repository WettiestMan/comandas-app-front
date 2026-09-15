import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import type { ApiResponse } from '@/types/api.types'
import type { CloseTableResult, FloorWaiter, OpenTablePayload, Table, TableServiceSnapshot } from '@/modules/tables/types'

async function getJson<T>(url: string): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url)
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

export const tablesService = {
  list: (): Promise<Table[]> =>
    env.useMocks ? tablesMockRepository.listTables() : getJson(API_ENDPOINTS.tables),

  get: (tableId: string): Promise<Table> =>
    env.useMocks ? tablesMockRepository.getTable(tableId) : getJson(`${API_ENDPOINTS.tables}/${tableId}`),

  getService: (tableId: string): Promise<TableServiceSnapshot> =>
    env.useMocks
      ? tablesMockRepository.getService(tableId)
      : getJson(`${API_ENDPOINTS.tables}/${tableId}/service`),

  listWaiters: (): Promise<FloorWaiter[]> =>
    env.useMocks ? tablesMockRepository.listWaiters() : getJson(API_ENDPOINTS.tableWaiters),

  open: (payload: OpenTablePayload): Promise<TableServiceSnapshot> =>
    env.useMocks
      ? tablesMockRepository.openTable(payload)
      : sendJson('post', `${API_ENDPOINTS.tables}/${payload.tableId}/open`, payload),

  close: (tableId: string): Promise<CloseTableResult> =>
    env.useMocks
      ? tablesMockRepository.closeTable(tableId)
      : sendJson('post', `${API_ENDPOINTS.tables}/${tableId}/close`),
}
