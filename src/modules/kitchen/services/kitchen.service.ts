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
  KitchenPassBoard,
  KitchenEvent,
  KitchenReasonPayload,
  PassOrder,
  PassTable,
  ServiceCourse,
  ServiceMode,
} from '@/modules/kitchen/types/kitchen.types'
import { buildItemHistory } from '@/modules/kitchen/utils/kitchenHistory'
import { COURSE_LABELS, KITCHEN_STATUS_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { buildCoordinationGroups, buildDispatchGroups } from '@/modules/kitchen/utils/coordination'
import { deriveKitchenQuantities } from '@/modules/kitchen/utils/kitchenQuantities'
import { buildPassTables, summarizePassOrder, tableCodeOf } from '@/modules/kitchen/utils/passGrouping'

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
  const status = (pickString(row, 'status') || 'PENDING') as KitchenItem['status']
  const quantity = pickNumber(row, 1, 'quantity')
  const preparedQty = pickNumber(
    row,
    ['READY', 'WAITING_COORDINATION', 'READY_TO_SERVE', 'SERVED'].includes(status) ? quantity : 0,
    'prepared_qty',
    'preparedQty',
  )
  const releasedQty = pickNumber(
    row,
    status === 'READY_TO_SERVE' || status === 'SERVED' ? quantity : 0,
    'released_qty',
    'releasedQty',
  )
  const servedQty = pickNumber(row, status === 'SERVED' ? quantity : 0, 'served_qty', 'servedQty')
  const startedQty = pickNumber(
    row,
    pickNullable(row, 'preparation_started_at', 'preparationStartedAt') || preparedQty > 0 ? quantity : 0,
    'started_qty',
    'startedQty',
  )
  const quantities = deriveKitchenQuantities({
    quantity,
    startedQty,
    preparedQty,
    releasedQty,
    servedQty,
    preparationStartedAt: pickNullable(row, 'preparation_started_at', 'preparationStartedAt'),
  })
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
    quantity,
    preparedQty,
    releasedQty,
    servedQty,
    ...quantities,
    pendingQty: pickNumber(row, quantities.pendingQty, 'pending_qty', 'pendingQty'),
    preparingQty: pickNumber(row, quantities.preparingQty, 'preparing_qty', 'preparingQty'),
    availableQty: pickNumber(row, quantities.availableQty, 'available_qty', 'availableQty'),
    toPrepareQty: pickNumber(row, quantities.toPrepareQty, 'to_prepare_qty', 'toPrepareQty'),
    toReleaseQty: pickNumber(row, quantities.toReleaseQty, 'to_release_qty', 'toReleaseQty'),
    toServeQty: pickNumber(row, quantities.toServeQty, 'to_serve_qty', 'toServeQty'),
    kitchenVersion: pickNumber(row, 0, 'kitchen_version', 'kitchenVersion'),
    batchId: pickString(row, 'batch_id', 'batchId', 'order_id', 'orderId'),
    batchLabel: pickString(row, 'batch_label', 'batchLabel') || `Tanda #${pickString(row, 'order_number', 'orderNumber')}`,
    kitchenArea: {
      id: pickString(area, 'id') || pickString(row, 'kitchen_area_id', 'kitchenAreaId'),
      name: pickString(area, 'name') || pickString(row, 'kitchen_area_name', 'kitchenAreaName'),
      slug: pickString(area, 'slug') || pickString(row, 'kitchen_area_slug', 'kitchenAreaSlug'),
      color: pickString(area, 'color') || pickString(row, 'kitchen_area_color', 'kitchenAreaColor') || 'slate',
    },
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || 'OTHER') as KitchenItem['serviceCourse'],
    serviceMode: (pickString(row, 'service_mode', 'serviceMode') || 'COORDINATED') as ServiceMode,
    status,
    statusLabel: pickString(row, 'status_label', 'statusLabel') || KITCHEN_STATUS_LABELS[status],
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
    servedByName: pickNullable(row, 'served_by_name', 'servedByName'),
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
    started_qty: item.startedQty,
    prepared_qty: item.preparedQty,
    released_qty: item.releasedQty,
    served_qty: item.servedQty,
    pending_qty: item.pendingQty,
    preparing_qty: item.preparingQty,
    available_qty: item.availableQty,
    to_prepare_qty: item.toPrepareQty,
    to_release_qty: item.toReleaseQty,
    to_serve_qty: item.toServeQty,
    kitchen_version: item.kitchenVersion,
    batch_id: item.batchId,
    batch_label: item.batchLabel,
    kitchen_area: item.kitchenArea,
    service_course: item.serviceCourse,
    service_mode: item.serviceMode,
    status: item.status,
    status_label: item.statusLabel,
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
    key: pickString(row, 'key') || (sample ? `${sample.tableSessionId}:${sample.orderId}:${sample.serviceCourse}` : ''),
    tableSessionId: pickString(row, 'table_session_id', 'tableSessionId') || sample?.tableSessionId || '',
    orderId: pickString(row, 'order_id', 'orderId') || sample?.orderId || '',
    orderNumber: pickString(row, 'order_number', 'orderNumber') || sample?.orderNumber || '',
    accountId: pickString(row, 'account_id', 'accountId') || sample?.accountId || '',
    tableName: pickString(row, 'table_name', 'tableName') || sample?.tableName || '',
    accountLabel: pickString(row, 'account_label', 'accountLabel') || sample?.accountLabel || '',
    waiterName: pickString(row, 'waiter_name', 'waiterName') || sample?.waiterName || '',
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || sample?.serviceCourse || 'OTHER') as ServiceCourse,
    serviceMode: (pickString(row, 'service_mode', 'serviceMode') || sample?.serviceMode || 'COORDINATED') as ServiceMode,
    items,
    readyCount: pickNumber(row, items.reduce((sum, item) => sum + item.preparedQty, 0), 'ready_count', 'readyCount'),
    total: pickNumber(row, items.reduce((sum, item) => sum + item.quantity, 0), 'total'),
    releasedQty: pickNumber(row, items.reduce((sum, item) => sum + item.releasedQty, 0), 'released_qty', 'releasedQty'),
    complete: Boolean(row.complete) || (items.length > 0 && items.every((item) => item.toPrepareQty === 0)),
    canRelease: Boolean(row.can_release ?? row.canRelease),
    statusLabel: pickString(row, 'status_label', 'statusLabel') || (items.every((item) => item.toPrepareQty === 0) ? 'Preparación completa · Pendiente de liberar' : 'En preparación'),
  }
}

function mapPassOrder(dto: unknown): PassOrder {
  const row = asRecord(dto)
  const items = (Array.isArray(row.items) ? row.items : []).map(mapKitchenItem)
  const fallback = items.length ? summarizePassOrder(items) : null
  return {
    key: pickString(row, 'key') || fallback?.key || '',
    orderId: pickString(row, 'order_id', 'orderId') || fallback?.orderId || '',
    orderNumber: pickString(row, 'order_number', 'orderNumber') || fallback?.orderNumber || '',
    tableId: pickString(row, 'table_id', 'tableId') || fallback?.tableId || '',
    tableName: pickString(row, 'table_name', 'tableName') || fallback?.tableName || '',
    tableSessionId: pickString(row, 'table_session_id', 'tableSessionId') || fallback?.tableSessionId || '',
    accountId: pickString(row, 'account_id', 'accountId') || fallback?.accountId || '',
    accountLabel: pickString(row, 'account_label', 'accountLabel') || fallback?.accountLabel || '',
    waiterName: pickString(row, 'waiter_name', 'waiterName') || fallback?.waiterName || '',
    serviceMode: (pickString(row, 'service_mode', 'serviceMode') || fallback?.serviceMode || 'COORDINATED') as ServiceMode,
    sentAt: pickNullable(row, 'sent_at', 'sentAt') || fallback?.sentAt || null,
    items,
    quantity: pickNumber(row, fallback?.quantity ?? 0, 'quantity'),
    preparedQty: pickNumber(row, fallback?.preparedQty ?? 0, 'prepared_qty', 'preparedQty'),
    servedQty: pickNumber(row, fallback?.servedQty ?? 0, 'served_qty', 'servedQty'),
    toPrepareQty: pickNumber(row, fallback?.toPrepareQty ?? 0, 'to_prepare_qty', 'toPrepareQty'),
    toReleaseQty: pickNumber(row, fallback?.toReleaseQty ?? 0, 'to_release_qty', 'toReleaseQty'),
    toServeQty: pickNumber(row, fallback?.toServeQty ?? 0, 'to_serve_qty', 'toServeQty'),
    completed: Boolean(row.completed ?? fallback?.completed),
    canConfirmJoint: Boolean(row.can_confirm_joint ?? row.canConfirmJoint ?? fallback?.canConfirmJoint),
    jointQuantity: pickNumber(row, fallback?.jointQuantity ?? 0, 'joint_quantity', 'jointQuantity'),
    blockReason: pickNullable(row, 'block_reason', 'blockReason') ?? fallback?.blockReason ?? null,
    statusLabel: pickString(row, 'status_label', 'statusLabel') || fallback?.statusLabel || '',
  }
}

function mapPassTable(dto: unknown): PassTable {
  const row = asRecord(dto)
  const orders = (Array.isArray(row.orders) ? row.orders : []).map(mapPassOrder)
  return {
    tableId: pickString(row, 'table_id', 'tableId') || orders[0]?.tableId || '',
    tableName: pickString(row, 'table_name', 'tableName') || orders[0]?.tableName || '',
    tableCode: pickString(row, 'table_code', 'tableCode') || tableCodeOf(orders[0]?.tableName ?? ''),
    tableSessionId: pickString(row, 'table_session_id', 'tableSessionId') || orders[0]?.tableSessionId || '',
    waiterName: pickString(row, 'waiter_name', 'waiterName') || orders[0]?.waiterName || '',
    activeOrderCount: pickNumber(row, orders.length, 'active_order_count', 'activeOrderCount'),
    orders,
  }
}

function mapDispatchGroup(dto: unknown): DispatchGroup {
  const row = asRecord(dto)
  const items = (Array.isArray(row.items) ? row.items : []).map(mapKitchenItem)
  const sample = items[0]
  return {
    key: pickString(row, 'key') || (sample ? `${sample.tableSessionId}:${sample.orderId}:${sample.serviceCourse}` : ''),
    tableId: pickString(row, 'table_id', 'tableId') || sample?.tableId || '',
    tableSessionId: pickString(row, 'table_session_id', 'tableSessionId') || sample?.tableSessionId || '',
    orderId: pickString(row, 'order_id', 'orderId') || sample?.orderId || '',
    orderNumber: pickString(row, 'order_number', 'orderNumber') || sample?.orderNumber || '',
    tableName: pickString(row, 'table_name', 'tableName') || sample?.tableName || '',
    accountLabel: pickString(row, 'account_label', 'accountLabel') || sample?.accountLabel || '',
    waiterName: pickString(row, 'waiter_name', 'waiterName') || sample?.waiterName || '',
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || sample?.serviceCourse || 'OTHER') as ServiceCourse,
    items,
    readyToServeAt: pickString(row, 'ready_to_serve_at', 'readyToServeAt') || sample?.readyToServeAt || sample?.readyAt || '',
    toServeQty: pickNumber(row, items.reduce((sum, item) => sum + item.toServeQty, 0), 'to_serve_qty', 'toServeQty'),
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

  startPreparation: (id: string, payload?: { quantity?: number; idempotencyKey?: string; version?: number }): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.startPreparation(id, payload?.quantity)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/start`, {
          quantity: payload?.quantity,
          idempotency_key: payload?.idempotencyKey,
          version: payload?.version,
        }).then(mapKitchenItem),

  markReady: (id: string, payload?: { quantity?: number; idempotencyKey?: string; version?: number }): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.markReady(id, payload?.quantity)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/ready`, {
          quantity: payload?.quantity,
          idempotency_key: payload?.idempotencyKey,
          version: payload?.version,
        }).then(mapKitchenItem),

  releaseCoordination: (id: string, payload?: { quantity?: number; idempotencyKey?: string }): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.releaseCoordination(id)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/release`, {
          quantity: payload?.quantity,
          idempotency_key: payload?.idempotencyKey,
        }).then(mapKitchenItem),

  releaseGroup: (
    tableSessionId: string,
    accountId: string,
    serviceCourse: ServiceCourse,
    extra?: { orderId?: string; partial?: boolean; reasonId?: string; note?: string; idempotencyKey?: string },
  ): Promise<KitchenItem[]> =>
    useKitchenMocks
      ? kitchenMockRepository.releaseGroup(tableSessionId, accountId, serviceCourse)
      : sendJson<unknown[]>('post', `${API_ENDPOINTS.kitchen}/groups/release`, {
          table_session_id: tableSessionId,
          account_id: accountId,
          order_id: extra?.orderId,
          service_course: serviceCourse,
          partial: extra?.partial,
          reason_id: extra?.reasonId,
          note: extra?.note,
          idempotency_key: extra?.idempotencyKey,
        }).then((rows) => rows.map(mapKitchenItem)),

  serveItem: (id: string, payload?: { quantity?: number; idempotencyKey?: string }): Promise<KitchenItem> =>
    useKitchenMocks
      ? kitchenMockRepository.serveItem(id, payload?.quantity)
      : sendJson('post', `${API_ENDPOINTS.kitchenItems}/${id}/serve`, {
          quantity: payload?.quantity,
          idempotency_key: payload?.idempotencyKey,
        }).then(mapKitchenItem),

  serveGroup: (ids: string[], extra?: { items?: { id: string; quantity: number }[]; idempotencyKey?: string }): Promise<KitchenItem[]> =>
    useKitchenMocks
      ? kitchenMockRepository.serveGroup(ids)
      : sendJson<unknown[]>('post', `${API_ENDPOINTS.kitchen}/dispatch/serve`, {
          ids: extra?.items ? undefined : ids,
          items: extra?.items,
          idempotency_key: extra?.idempotencyKey,
        }).then((rows) => rows.map(mapKitchenItem)),

  serveOrder: (orderId: string, extra?: { idempotencyKey?: string }): Promise<KitchenItem[]> =>
    useKitchenMocks
      ? kitchenMockRepository.serveOrder(orderId)
      : sendJson<unknown[]>('post', `${API_ENDPOINTS.kitchen}/orders/${orderId}/serve`, {
          idempotency_key: extra?.idempotencyKey,
        }).then((rows) => rows.map(mapKitchenItem)),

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

  getPassBoard: (page = 1): Promise<KitchenPassBoard> =>
    useKitchenMocks
      ? kitchenMockRepository.getPassBoard(page)
      : getJson(API_ENDPOINTS.kitchenPass, { page: String(page) }).then((dto) => {
          const row = asRecord(dto)
          const served = asRecord(row.served)
          const readyToServe = (Array.isArray(row.ready_to_serve) ? row.ready_to_serve : []).map(mapDispatchGroup)
          const fallbackItems = [
            ...(Array.isArray(row.to_coordinate) ? row.to_coordinate : []).flatMap((group) => {
              const mapped = mapCoordinationGroup(group)
              return mapped.items
            }),
            ...readyToServe.flatMap((group) => group.items),
          ]
          return {
            tables: Array.isArray(row.tables) ? row.tables.map(mapPassTable) : buildPassTables(fallbackItems, 'active'),
            completed: Array.isArray(row.completed) ? row.completed.map(mapPassTable) : [],
            toCoordinate: (Array.isArray(row.to_coordinate) ? row.to_coordinate : []).map(mapCoordinationGroup),
            readyToServe,
            served: {
              data: (Array.isArray(served.data) ? served.data : []).map(mapKitchenItem),
              meta: {
                page: pickNumber(asRecord(served.meta), 1, 'page'),
                perPage: pickNumber(asRecord(served.meta), 20, 'per_page', 'perPage'),
                total: pickNumber(asRecord(served.meta), 0, 'total'),
              },
            },
          }
        }),

  getEvents: (afterId = 0): Promise<{ lastId: number; events: KitchenEvent[] }> =>
    useKitchenMocks
      ? Promise.resolve({ lastId: afterId, events: [] })
      : getJson(API_ENDPOINTS.kitchenEvents, { after_id: String(afterId) }).then((dto) => {
          const row = asRecord(dto)
          const events = (Array.isArray(row.events) ? row.events : []).map((event) => {
            const current = asRecord(event)
            return {
              id: pickNumber(current, 0, 'id'),
              type: pickString(current, 'type'),
              tableId: pickNullable(current, 'table_id', 'tableId'),
              tableSessionId: pickNullable(current, 'table_session_id', 'tableSessionId'),
              orderItemId: pickNullable(current, 'order_item_id', 'orderItemId'),
              payload: asRecord(current.payload),
              createdAt: pickNullable(current, 'created_at', 'createdAt'),
            }
          })
          return { lastId: pickNumber(row, afterId, 'last_id', 'lastId'), events }
        }),

  updateServiceMode: (tableSessionId: string, serviceMode: ServiceMode): Promise<void> =>
    useKitchenMocks
      ? kitchenMockRepository.updateServiceMode(tableSessionId, serviceMode)
      : sendJson('patch', `/table-sessions/${tableSessionId}/service-mode`, { service_mode: serviceMode }),
}

export function readyToastCopy(tableName: string, course: ServiceCourse, count: number): string {
  return `${tableName}\n${COURSE_LABELS[course]} listos para servir\n${count} plato${count === 1 ? '' : 's'}`
}
