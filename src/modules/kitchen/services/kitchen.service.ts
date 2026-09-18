import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { kitchenMockRepository } from '@/modules/kitchen/services/kitchen.mocks'
import type { ApiResponse } from '@/types/api.types'
import type {
  CoordinationGroup,
  DispatchGroup,
  KitchenBoard,
  KitchenDto,
  KitchenItem,
  KitchenItemHistory,
  KitchenReasonPayload,
  ServiceCourse,
  ServiceMode,
} from '@/modules/kitchen/types/kitchen.types'
import { buildItemHistory } from '@/modules/kitchen/utils/kitchenHistory'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { buildCoordinationGroups, buildDispatchGroups } from '@/modules/kitchen/utils/coordination'

const useKitchenMocks = env.kitchenUseMocks

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function pickString(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'string' && value.length > 0) return value
    if (typeof value === 'number') return String(value)
  }
  return ''
}

function pickNumber(row: Record<string, unknown>, fallback: number, ...keys: string[]): number {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value !== '' && Number.isFinite(Number(value))) return Number(value)
  }
  return fallback
}

function pickNullable(row: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key]
    if (value === null) return null
    if (typeof value === 'string') return value
  }
  return null
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (typeof item === 'string') return item
    if (item && typeof item === 'object' && 'name' in item && typeof item.name === 'string') return item.name
    if (item && typeof item === 'object' && 'option_name' in item && typeof item.option_name === 'string') return item.option_name
    if (item && typeof item === 'object' && 'optionName' in item && typeof item.optionName === 'string') return item.optionName
    return String(item)
  }).filter(Boolean)
}

export function mapKitchenItem(dto: unknown): KitchenItem {
  const row = asRecord(dto)
  const product = asRecord(row.product)
  const area = asRecord(row.kitchen_area ?? row.kitchenArea)
  return {
    id: pickString(row, 'id'),
    orderId: pickString(row, 'order_id', 'orderId'),
    orderNumber: pickString(row, 'order_number', 'orderNumber'),
    tableId: pickString(row, 'table_id', 'tableId'),
    tableName: pickString(row, 'table_name', 'tableName'),
    tableSessionId: pickString(row, 'table_session_id', 'tableSessionId'),
    accountId: pickString(row, 'account_id', 'accountId'),
    accountLabel: pickString(row, 'account_label', 'accountLabel') || 'Cuenta General',
    waiterName: pickString(row, 'waiter_name', 'waiterName'),
    dinerCount: pickNumber(row, 0, 'diner_count', 'dinerCount'),
    product: {
      id: pickString(product, 'id') || pickString(row, 'product_id', 'productId'),
      name: pickString(product, 'name') || pickString(row, 'product_name', 'productName'),
    },
    quantity: pickNumber(row, 1, 'quantity'),
    kitchenArea: {
      id: pickString(area, 'id') || pickString(row, 'kitchen_area_id', 'kitchenAreaId'),
      name: pickString(area, 'name') || pickString(row, 'kitchen_area_name', 'kitchenAreaName'),
      slug: pickString(area, 'slug') || pickString(row, 'kitchen_area_slug', 'kitchenAreaSlug'),
      color: pickString(area, 'color') || pickString(row, 'kitchen_area_color', 'kitchenAreaColor') || 'slate',
    },
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || 'OTHER') as KitchenItem['serviceCourse'],
    serviceMode: (pickString(row, 'service_mode', 'serviceMode') || 'COORDINATED') as ServiceMode,
    status: (pickString(row, 'status') || 'PENDING') as KitchenItem['status'],
    preparationTimeMinutes: pickNumber(row, 15, 'preparation_time_minutes', 'preparationTimeMinutes'),
    warningPercent: pickNumber(row, 70, 'warning_percent', 'warningPercent'),
    delayPercent: pickNumber(row, 100, 'delay_percent', 'delayPercent'),
    sentAt: pickString(row, 'sent_at', 'sentAt'),
    preparationStartedAt: pickNullable(row, 'preparation_started_at', 'preparationStartedAt'),
    readyAt: pickNullable(row, 'ready_at', 'readyAt'),
    readyToServeAt: pickNullable(row, 'ready_to_serve_at', 'readyToServeAt'),
    servedAt: pickNullable(row, 'served_at', 'servedAt'),
    cancelledAt: pickNullable(row, 'cancelled_at', 'cancelledAt'),
    rejectedAt: pickNullable(row, 'rejected_at', 'rejectedAt'),
    modifiers: stringList(row.modifiers),
    allergens: stringList(row.allergens),
    removedIngredients: stringList(row.removed_ingredients ?? row.removedIngredients),
    notes: pickNullable(row, 'notes'),
    cancellationReasonName: pickNullable(row, 'cancellation_reason_name', 'cancellationReasonName'),
    rejectionReasonName: pickNullable(row, 'rejection_reason_name', 'rejectionReasonName'),
  }
}

export function kitchenItemToDto(item: KitchenItem): KitchenDto {
  return {
    id: item.id,
    order_id: item.orderId,
    order_number: item.orderNumber,
    table_id: item.tableId,
    table_name: item.tableName,
    table_session_id: item.tableSessionId,
    account_id: item.accountId,
    account_label: item.accountLabel,
    waiter_name: item.waiterName,
    diner_count: item.dinerCount,
    product: item.product,
    quantity: item.quantity,
    kitchen_area: item.kitchenArea,
    service_course: item.serviceCourse,
    service_mode: item.serviceMode,
    status: item.status,
    preparation_time_minutes: item.preparationTimeMinutes,
    warning_percent: item.warningPercent,
    delay_percent: item.delayPercent,
    sent_at: item.sentAt,
    preparation_started_at: item.preparationStartedAt,
    ready_at: item.readyAt,
    ready_to_serve_at: item.readyToServeAt,
    served_at: item.servedAt,
    cancelled_at: item.cancelledAt,
    rejected_at: item.rejectedAt,
    modifiers: item.modifiers,
    allergens: item.allergens,
    removed_ingredients: item.removedIngredients,
    notes: item.notes,
    cancellation_reason_name: item.cancellationReasonName,
    rejection_reason_name: item.rejectionReasonName,
  }
}

async function getJson<T>(url: string, params?: Record<string, string>): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url, { params })
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

function mapBoard(dto: unknown): KitchenBoard {
  const row = asRecord(dto)
  const items = Array.isArray(row.items) ? row.items.map(mapKitchenItem) : Array.isArray(dto) ? (dto as unknown[]).map(mapKitchenItem) : []
  const areas = Array.isArray(row.areas)
    ? row.areas.map((area) => {
        const current = asRecord(area)
        return {
          id: pickString(current, 'id'),
          name: pickString(current, 'name'),
          slug: pickString(current, 'slug'),
          color: pickString(current, 'color') || 'slate',
        }
      })
    : []
  const metrics = asRecord(row.metrics)
  return {
    items,
    areas,
    metrics: {
      pending: pickNumber(metrics, items.filter((item) => item.status === 'PENDING').length, 'pending'),
      preparing: pickNumber(metrics, items.filter((item) => item.status === 'IN_PREPARATION').length, 'preparing'),
      ready: pickNumber(metrics, items.filter((item) => item.status === 'READY' || item.status === 'WAITING_COORDINATION' || item.status === 'READY_TO_SERVE').length, 'ready'),
      delayed: pickNumber(metrics, 0, 'delayed'),
    },
    shiftLabel: pickString(row, 'shift_label', 'shiftLabel') || 'Turno activo',
  }
}

function mapCoordinationGroup(dto: unknown): CoordinationGroup {
  const row = asRecord(dto)
  const items = (Array.isArray(row.items) ? row.items : []).map(mapKitchenItem)
  const sample = items[0]
  return {
    key: pickString(row, 'key') || (sample ? `${sample.tableSessionId}:${sample.accountId}:${sample.serviceCourse}` : ''),
    tableSessionId: pickString(row, 'table_session_id', 'tableSessionId') || sample?.tableSessionId || '',
    accountId: pickString(row, 'account_id', 'accountId') || sample?.accountId || '',
    tableName: pickString(row, 'table_name', 'tableName') || sample?.tableName || '',
    accountLabel: pickString(row, 'account_label', 'accountLabel') || sample?.accountLabel || '',
    waiterName: pickString(row, 'waiter_name', 'waiterName') || sample?.waiterName || '',
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || sample?.serviceCourse || 'OTHER') as ServiceCourse,
    serviceMode: (pickString(row, 'service_mode', 'serviceMode') || sample?.serviceMode || 'COORDINATED') as ServiceMode,
    items,
    readyCount: pickNumber(row, items.filter((item) => item.status === 'READY' || item.status === 'WAITING_COORDINATION' || item.status === 'READY_TO_SERVE').length, 'ready_count', 'readyCount'),
    total: pickNumber(row, items.length, 'total'),
    complete: Boolean(row.complete) || (items.length > 0 && items.every((item) => item.status === 'READY' || item.status === 'WAITING_COORDINATION' || item.status === 'READY_TO_SERVE')),
  }
}

function mapDispatchGroup(dto: unknown): DispatchGroup {
  const row = asRecord(dto)
  const items = (Array.isArray(row.items) ? row.items : []).map(mapKitchenItem)
  const sample = items[0]
  return {
    key: pickString(row, 'key') || (sample ? `${sample.tableId}:${sample.serviceCourse}` : ''),
    tableName: pickString(row, 'table_name', 'tableName') || sample?.tableName || '',
    accountLabel: pickString(row, 'account_label', 'accountLabel') || sample?.accountLabel || '',
    waiterName: pickString(row, 'waiter_name', 'waiterName') || sample?.waiterName || '',
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || sample?.serviceCourse || 'OTHER') as ServiceCourse,
    items,
    readyToServeAt: pickString(row, 'ready_to_serve_at', 'readyToServeAt') || sample?.readyToServeAt || sample?.readyAt || '',
  }
}

export const kitchenService = {
  getKitchenBoard: (areaId?: string): Promise<KitchenBoard> =>
    useKitchenMocks
      ? kitchenMockRepository.getKitchenBoard(areaId)
      : getJson(API_ENDPOINTS.kitchenBoard, areaId && areaId !== 'all' ? { area_id: areaId } : undefined).then(mapBoard),

  getKitchenAreaBoard: (areaId: string): Promise<KitchenBoard> =>
    useKitchenMocks
      ? kitchenMockRepository.getKitchenAreaBoard(areaId)
      : getJson(API_ENDPOINTS.kitchenBoard, { area_id: areaId }).then(mapBoard),

  startPreparation: (id: string): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.startPreparation(id)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/start`).then(mapKitchenItem),

  markReady: (id: string): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.markReady(id)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/ready`).then(mapKitchenItem),

  releaseCoordination: (id: string): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.releaseCoordination(id)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/release`).then(mapKitchenItem),

  releaseGroup: (tableSessionId: string, accountId: string, serviceCourse: ServiceCourse): Promise<KitchenItem[]> =>
    useKitchenMocks
      ? kitchenMockRepository.releaseGroup(tableSessionId, accountId, serviceCourse)
      : sendJson<unknown[]>('post', `${API_ENDPOINTS.kitchen}/groups/release`, {
          table_session_id: tableSessionId,
          account_id: accountId,
          service_course: serviceCourse,
        }).then((rows) => rows.map(mapKitchenItem)),

  serveItem: (id: string): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.serveItem(id)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/serve`).then(mapKitchenItem),

  serveGroup: (ids: string[]): Promise<KitchenItem[]> =>
    useKitchenMocks
      ? kitchenMockRepository.serveGroup(ids)
      : sendJson<unknown[]>('post', `${API_ENDPOINTS.kitchen}/dispatch/serve`, { ids }).then((rows) => rows.map(mapKitchenItem)),

  cancelItem: (id: string, payload: KitchenReasonPayload): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.cancelItem(id, payload)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/cancel`, {
          reason_id: payload.reasonId,
          note: payload.note,
        }).then(mapKitchenItem),

  rejectItem: (id: string, payload: KitchenReasonPayload): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.rejectItem(id, payload)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/reject`, {
          reason_id: payload.reasonId,
          note: payload.note,
        }).then(mapKitchenItem),

  getCoordinationBoard: (course?: ServiceCourse | 'all'): Promise<CoordinationGroup[]> =>
    useKitchenMocks
      ? kitchenMockRepository.getCoordinationBoard(course)
      : getJson(API_ENDPOINTS.kitchenCoordination, course && course !== 'all' ? { course } : undefined).then((dto) => {
          const row = asRecord(dto)
          if (Array.isArray(row.items)) {
            const groups = buildCoordinationGroups(row.items.map(mapKitchenItem))
            return course && course !== 'all' ? groups.filter((group) => group.serviceCourse === course) : groups
          }
          const groups = Array.isArray(dto) ? dto : row.groups
          if (!Array.isArray(groups)) return []
          return groups.map(mapCoordinationGroup)
        }),

  getDispatchBoard: (): Promise<DispatchGroup[]> =>
    useKitchenMocks
      ? kitchenMockRepository.getDispatchBoard()
      : getJson(API_ENDPOINTS.kitchenDispatch).then((dto) => {
          const row = asRecord(dto)
          if (Array.isArray(row.items)) {
            return buildDispatchGroups(row.items.map(mapKitchenItem))
          }
          const groups = Array.isArray(dto) ? dto : row.groups
          if (!Array.isArray(groups)) return []
          return groups.map(mapDispatchGroup)
        }),

  getItemHistory: async (id: string): Promise<KitchenItemHistory> => {
    if (useKitchenMocks) {
      return kitchenMockRepository.getItemHistory(id)
    }
    const dto = await getJson(`${API_ENDPOINTS.kitchenItems}/${id}/history`)
    const row = asRecord(dto)
    const item = mapKitchenItem(row.item ?? dto)
    return row.events ? (dto as KitchenItemHistory) : buildItemHistory(item)
  },

  updateServiceMode: (tableSessionId: string, serviceMode: ServiceMode): Promise<void> =>
    useKitchenMocks
      ? kitchenMockRepository.updateServiceMode(tableSessionId, serviceMode)
      : sendJson('patch', `${API_ENDPOINTS.tables}/${tableSessionId}/service-mode`, { service_mode: serviceMode }),
}

export function readyToastCopy(tableName: string, course: ServiceCourse, count: number): string {
  return `${tableName}\n${COURSE_LABELS[course]} listos para servir\n${count} plato${count === 1 ? '' : 's'}`
}
