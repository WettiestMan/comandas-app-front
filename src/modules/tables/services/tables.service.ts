import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import type { ApiResponse } from '@/types/api.types'
import type { CloseTableResult, FloorWaiter, OpenTablePayload, Table, TableServiceSnapshot } from '@/modules/tables/types'
import { mapCloseTableResult, mapServiceSnapshot, mapTable, mapTableList } from '@/modules/tables/services/tables.mapper'

async function getJson<T>(url: string): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url)
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

export const tablesService = {
  list: async (): Promise<Table[]> =>
    env.useMocks ? tablesMockRepository.listTables() : mapTableList(await getJson(API_ENDPOINTS.tables)),

  get: async (tableId: string): Promise<Table> =>
    env.useMocks ? tablesMockRepository.getTable(tableId) : mapTable(await getJson(`${API_ENDPOINTS.tables}/${tableId}`)),

  getService: async (tableId: string): Promise<TableServiceSnapshot> =>
    env.useMocks
      ? tablesMockRepository.getService(tableId)
      : mapServiceSnapshot(await getJson(`${API_ENDPOINTS.tables}/${tableId}/service`)),

  listWaiters: (): Promise<FloorWaiter[]> =>
    env.useMocks ? tablesMockRepository.listWaiters() : getJson(API_ENDPOINTS.tableWaiters),

  open: async (payload: OpenTablePayload): Promise<TableServiceSnapshot> =>
    env.useMocks
      ? tablesMockRepository.openTable(payload)
      : mapServiceSnapshot(
          await sendJson('post', `${API_ENDPOINTS.tables}/${payload.tableId}/open`, {
            diner_count: payload.dinerCount,
            waiter_id: payload.waiterId,
            waiter_name: payload.waiterName,
            notes: payload.notes,
            service_mode: payload.serviceMode,
          }),
        ),

  close: async (tableId: string): Promise<CloseTableResult> =>
    env.useMocks
      ? tablesMockRepository.closeTable(tableId)
      : mapCloseTableResult(await sendJson('post', `${API_ENDPOINTS.tables}/${tableId}/close`)),

  updateServiceMode: (sessionId: string, serviceMode: OpenTablePayload['serviceMode']): Promise<void> =>
    env.useMocks
      ? tablesMockRepository.updateServiceMode(sessionId, serviceMode).then(() => undefined)
      : sendJson('patch', `${API_ENDPOINTS.tables}/${sessionId}/service-mode`, { service_mode: serviceMode }),
}
