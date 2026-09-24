import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { tablesMockRepository } from '@/modules/tables/services/tables.mocks'
import type { ApiResponse } from '@/types/api.types'
import type {
  Account,
  AccountItemAllocation,
  CloseTableResult,
  Diner,
  FloorWaiter,
  OpenTablePayload,
  Order,
  OrderItem,
  OrderItemModifier,
  Payment,
  Table,
  TableServiceSnapshot,
  TableSession,
} from '@/modules/tables/types'
import { asRecord, pickString } from '../utils/records'

async function getJson<T>(url: string): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url)
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

function openTableToDto(payload: OpenTablePayload): Record<string, unknown> {
  return {
    diner_count: payload.dinerCount,
    waiter_id: payload.waiterId,
    waiter_name: payload.waiterName,
    notes: payload.notes,
    service_mode: payload.serviceMode,
  }
}

function pickNumber(dto: Record<string, unknown>, key: string, fallback = 0): number {
  const value = dto[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function pickBoolean(dto: Record<string, unknown>, key: string, fallback = false): boolean {
  return typeof dto[key] === 'boolean' ? dto[key] : fallback
}

function pickNullableString(dto: Record<string, unknown>, key: string): string | null {
  return typeof dto[key] === 'string' ? dto[key] : null
}

function mapTable(dto: unknown): Table {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
    capacity: pickNumber(row, 'capacity'),
    status: pickString(row, 'status') as Table['status'],
    isActive: pickBoolean(row, 'is_active'),
    occupiedSince: pickNullableString(row, 'occupied_since'),
    dinerCount: row.diner_count === null ? null : pickNumber(row, 'diner_count'),
    waiterName: pickNullableString(row, 'waiter_name'),
    waiterId: pickNullableString(row, 'waiter_id'),
    currentSessionId: pickNullableString(row, 'current_session_id'),
    pendingBalance: pickNumber(row, 'pending_balance'),
    readyToServeQty: pickNumber(row, 'ready_to_serve_qty'),
    pendingPrepQty: pickNumber(row, 'pending_prep_qty'),
    waitingReleaseQty: pickNumber(row, 'waiting_release_qty'),
    preparingQty: pickNumber(row, 'preparing_qty'),
  }
}

function mapSession(dto: unknown): TableSession {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    tableId: pickString(row, 'table_id'),
    waiterId: pickString(row, 'waiter_id'),
    waiterName: pickString(row, 'waiter_name'),
    dinerCount: pickNumber(row, 'diner_count'),
    notes: pickString(row, 'notes'),
    serviceMode: pickString(row, 'service_mode', 'serviceMode') === 'AS_READY' ? 'AS_READY' : 'COORDINATED',
    openedAt: pickString(row, 'opened_at'),
    closedAt: pickNullableString(row, 'closed_at'),
    status: pickString(row, 'status') as TableSession['status'],
    commandCount: pickNumber(row, 'command_count'),
    consumedTotal: pickNumber(row, 'consumed_total'),
  }
}

function mapDiner(dto: unknown): Diner {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    sessionId: pickString(row, 'session_id'),
    name: pickString(row, 'name'),
    accountId: pickNullableString(row, 'account_id'),
  }
}

function mapAccount(dto: unknown): Account {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    sessionId: pickString(row, 'session_id'),
    tableId: pickString(row, 'table_id'),
    name: pickString(row, 'name'),
    dinerCount: pickNumber(row, 'diner_count'),
    assignedDinerIds: Array.isArray(row.assigned_diner_ids) ? row.assigned_diner_ids.map(String) : [],
    status: pickString(row, 'status') as Account['status'],
    subtotal: pickNumber(row, 'subtotal'),
    taxAmount: pickNumber(row, 'tax_amount'),
    serviceCharge: pickNumber(row, 'service_charge'),
    total: pickNumber(row, 'total'),
    paidAmount: pickNumber(row, 'paid_amount'),
    pendingBalance: pickNumber(row, 'pending_balance'),
    isGeneral: pickBoolean(row, 'is_general'),
  }
}

function mapAllocation(dto: unknown): AccountItemAllocation {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    accountId: pickString(row, 'account_id'),
    orderItemId: pickString(row, 'order_item_id'),
    quantity: pickNumber(row, 'quantity'),
    amount: pickNumber(row, 'amount'),
  }
}

function mapOrderItemModifier(dto: unknown): OrderItemModifier {
  const row = asRecord(dto)
  return {
    groupId: pickString(row, 'group_id'),
    groupName: pickString(row, 'group_name'),
    optionId: pickString(row, 'option_id'),
    optionName: pickString(row, 'option_name'),
    priceDelta: pickNumber(row, 'price_delta'),
  }
}

function mapOrderItem(dto: unknown): OrderItem {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    orderId: pickString(row, 'order_id'),
    accountId: pickString(row, 'account_id'),
    productId: pickString(row, 'product_id'),
    productName: pickString(row, 'product_name'),
    productImageUrl: pickNullableString(row, 'product_image_url'),
    kitchenAreaId: pickString(row, 'kitchen_area_id'),
    kitchenAreaName: pickString(row, 'kitchen_area_name'),
    kitchenAreaColor: pickString(row, 'kitchen_area_color'),
    unitPrice: pickNumber(row, 'unit_price'),
    quantity: pickNumber(row, 'quantity'),
    lineTotal: pickNumber(row, 'line_total'),
    modifiers: Array.isArray(row.modifiers) ? row.modifiers.map(mapOrderItemModifier) : [],
    removedIngredients: Array.isArray(row.removed_ingredients) ? row.removed_ingredients.map(String) : [],
    allergenIds: Array.isArray(row.allergen_ids) ? row.allergen_ids.map(String) : [],
    allergenWarning: pickBoolean(row, 'allergen_warning'),
    allergenAcknowledged: pickBoolean(row, 'allergen_acknowledged'),
    notes: pickString(row, 'notes'),
    status: pickString(row, 'status') as OrderItem['status'],
    sentAt: pickNullableString(row, 'sent_at'),
    startedAt: pickNullableString(row, 'started_at'),
    readyAt: pickNullableString(row, 'ready_at'),
    servedAt: pickNullableString(row, 'served_at'),
    cancelledAt: pickNullableString(row, 'cancelled_at'),
    cancellationReasonId: pickNullableString(row, 'cancellation_reason_id'),
    cancellationReasonName: pickNullableString(row, 'cancellation_reason_name'),
    cancellationNote: pickNullableString(row, 'cancellation_note'),
    startedQty: pickNumber(row, 'started_qty'),
    preparedQty: pickNumber(row, 'prepared_qty'),
    releasedQty: pickNumber(row, 'released_qty'),
    servedQty: pickNumber(row, 'served_qty'),
    toPrepareQty: pickNumber(row, 'to_prepare_qty'),
    toReleaseQty: pickNumber(row, 'to_release_qty'),
    toServeQty: pickNumber(row, 'to_serve_qty'),
    serviceMode: pickString(row, 'service_mode') === 'AS_READY' ? 'AS_READY' : pickString(row, 'service_mode') === 'COORDINATED' ? 'COORDINATED' : null,
    serviceCourse: pickNullableString(row, 'service_course'),
  }
}

function mapOrder(dto: unknown): Order {
  const row = asRecord(dto)
  const items = Array.isArray(row.items) ? row.items.map(mapOrderItem) : []
  const rawStatus = pickString(row, 'status')
  const sentLike = items.some((item) => item.status !== 'DRAFT' && item.status !== 'CANCELLED')
  const status = rawStatus === 'DRAFT' && sentLike ? 'SENT' : (rawStatus as Order['status'])
  return {
    id: pickString(row, 'id'),
    number: pickNumber(row, 'number'),
    sessionId: pickString(row, 'session_id'),
    tableId: pickString(row, 'table_id'),
    status,
    notes: pickString(row, 'notes'),
    createdAt: pickString(row, 'created_at'),
    sentAt: pickNullableString(row, 'sent_at'),
    serviceMode: pickString(row, 'service_mode') === 'AS_READY' ? 'AS_READY' : pickString(row, 'service_mode') === 'COORDINATED' ? 'COORDINATED' : null,
    items,
  }
}

function mapPayment(dto: unknown): Payment {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    accountId: pickString(row, 'account_id'),
    paymentMethodId: pickString(row, 'payment_method_id'),
    paymentMethodName: pickString(row, 'payment_method_name'),
    amount: pickNumber(row, 'amount'),
    receivedAmount: pickNumber(row, 'received_amount'),
    changeAmount: pickNumber(row, 'change_amount'),
    reference: pickNullableString(row, 'reference'),
    userName: pickNullableString(row, 'user_name'),
    createdAt: pickString(row, 'created_at'),
  }
}

function mapTableServiceSnapshot(dto: unknown): TableServiceSnapshot {
  const data = asRecord(dto)
  return {
    table: mapTable(data.table),
    session: data.session === null || data.session === undefined ? null : mapSession(data.session),
    diners: Array.isArray(data.diners) ? data.diners.map(mapDiner) : [],
    accounts: Array.isArray(data.accounts) ? data.accounts.map(mapAccount) : [],
    allocations: Array.isArray(data.allocations) ? data.allocations.map(mapAllocation) : [],
    orders: Array.isArray(data.orders) ? data.orders.map(mapOrder) : [],
    payments: Array.isArray(data.payments) ? data.payments.map(mapPayment) : [],
    taxPercent: pickNumber(data, 'tax_percent'),
    includeTaxInPrices: pickBoolean(data, 'include_tax_in_prices'),
    serviceChargePercent: pickNumber(data, 'service_charge_percent'),
  }
}

function mapFloorWaiter(dto: unknown): FloorWaiter {
  const data = asRecord(dto)
  return {
    id: pickString(data, 'id'),
    name: pickString(data, 'name'),
  }
}

export const tablesService = {
  list: (): Promise<Table[]> =>
    env.useMocks
      ? tablesMockRepository.listTables()
      : getJson<Record<string,unknown>[]>(API_ENDPOINTS.tables)
          .then(x => x.map(mapTable)),

  get: (tableId: string): Promise<Table> =>
    env.useMocks
      ? tablesMockRepository.getTable(tableId)
      : getJson(`${API_ENDPOINTS.tables}/${tableId}`).then(mapTable),

  getService: (tableId: string): Promise<TableServiceSnapshot> =>
    env.useMocks
      ? tablesMockRepository.getService(tableId)
      : getJson(`${API_ENDPOINTS.tables}/${tableId}/service`)
          .then(mapTableServiceSnapshot),

  listWaiters: (): Promise<FloorWaiter[]> =>
    env.useMocks
      ? tablesMockRepository.listWaiters()
      : getJson<Record<string,unknown>[]>(API_ENDPOINTS.tableWaiters)
          .then(x => x.map(mapFloorWaiter)),

  open: (payload: OpenTablePayload): Promise<TableServiceSnapshot> =>
    env.useMocks
      ? tablesMockRepository.openTable(payload)
      : sendJson('post', `${API_ENDPOINTS.tables}/${payload.tableId}/open`,
         openTableToDto(payload)).then(mapTableServiceSnapshot),

  close: (tableId: string): Promise<CloseTableResult> =>
    env.useMocks
      ? tablesMockRepository.closeTable(tableId)
      : sendJson('post', `${API_ENDPOINTS.tables}/${tableId}/close`),

  updateServiceMode: (sessionId: string, serviceMode: OpenTablePayload['serviceMode']): Promise<void> =>
    env.useMocks
      ? tablesMockRepository.updateServiceMode(sessionId, serviceMode).then(() => undefined)
      : sendJson('patch', `/table-sessions/${sessionId}/service-mode`, { service_mode: serviceMode }),
}
