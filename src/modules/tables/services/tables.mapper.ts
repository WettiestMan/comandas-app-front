import type {
  Account,
  AccountItemAllocation,
  Allergen,
  Diner,
  KitchenAreaRef,
  Order,
  OrderItem,
  Payment,
  PreBill,
  Product,
  ProductCatalog,
  ProductCategory,
  ProductModifierGroup,
  Table,
  TableServiceSnapshot,
  TableSession,
} from '@/modules/tables/types'
import { TABLE_STATUSES } from '@/modules/tables/types'
import { ORDER_ITEM_STATUSES, ORDER_LIFECYCLE_STATUSES } from '@/modules/tables/types/orders.types'
import { ACCOUNT_STATUSES } from '@/modules/tables/types/accounts.types'
import { spanishAllergenName } from '@/modules/tables/constants/catalog'
import { parseOrderServiceMode } from '@/modules/tables/utils/orderDelivery'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function asList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  const row = asRecord(value)
  if (Array.isArray(row.items)) return row.items
  if (Array.isArray(row.data)) return row.data
  return []
}

function pickString(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'string' && value.length > 0) return value
    if (typeof value === 'number') return String(value)
  }
  return ''
}

function pickNullable(row: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key]
    if (value === null) return null
    if (typeof value === 'string') return value
    if (typeof value === 'number') return String(value)
  }
  return null
}

function pickNumber(row: Record<string, unknown>, fallback: number, ...keys: string[]): number {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value !== '' && Number.isFinite(Number(value))) return Number(value)
  }
  return fallback
}

function pickBool(row: Record<string, unknown>, fallback: boolean, ...keys: string[]): boolean {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'boolean') return value
    if (value === 1 || value === '1') return true
    if (value === 0 || value === '0') return false
  }
  return fallback
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (typeof item === 'string') return item
    if (item && typeof item === 'object' && 'id' in item && typeof item.id === 'string') return item.id
    return String(item)
  })
}

export function mapTable(dto: unknown): Table {
  const row = asRecord(dto)
  const status = pickString(row, 'status')
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code', 'name'),
    name: pickString(row, 'name', 'code'),
    capacity: pickNumber(row, 0, 'capacity'),
    status: TABLE_STATUSES.includes(status as Table['status']) ? (status as Table['status']) : 'AVAILABLE',
    isActive: pickBool(row, true, 'is_active', 'isActive'),
    occupiedSince: pickNullable(row, 'occupied_since', 'occupiedSince'),
    dinerCount: (() => {
      const value = pickNumber(row, Number.NaN, 'diner_count', 'dinerCount')
      return Number.isFinite(value) ? value : null
    })(),
    waiterName: pickNullable(row, 'waiter_name', 'waiterName'),
    waiterId: pickNullable(row, 'waiter_id', 'waiterId'),
    currentSessionId: pickNullable(row, 'current_session_id', 'currentSessionId'),
    pendingBalance: pickNumber(row, 0, 'pending_balance', 'pendingBalance'),
    readyToServeQty: pickNumber(row, 0, 'ready_to_serve_qty', 'readyToServeQty'),
    pendingPrepQty: pickNumber(row, 0, 'pending_prep_qty', 'pendingPrepQty'),
    waitingReleaseQty: pickNumber(row, 0, 'waiting_release_qty', 'waitingReleaseQty'),
    preparingQty: pickNumber(row, 0, 'preparing_qty', 'preparingQty'),
  }
}

export function mapSession(dto: unknown): TableSession | null {
  if (!dto) return null
  const row = asRecord(dto)
  if (!pickString(row, 'id')) return null
  const mode = pickString(row, 'service_mode', 'serviceMode')
  const status = pickString(row, 'status') || 'OPEN'
  return {
    id: pickString(row, 'id'),
    tableId: pickString(row, 'table_id', 'tableId'),
    waiterId: pickString(row, 'waiter_id', 'waiterId'),
    waiterName: pickString(row, 'waiter_name', 'waiterName'),
    dinerCount: pickNumber(row, 0, 'diner_count', 'dinerCount'),
    notes: pickString(row, 'notes'),
    serviceMode: mode === 'AS_READY' ? 'AS_READY' : 'COORDINATED',
    openedAt: pickString(row, 'opened_at', 'openedAt'),
    closedAt: pickNullable(row, 'closed_at', 'closedAt'),
    status: status === 'CLOSED' ? 'CLOSED' : 'OPEN',
    commandCount: pickNumber(row, 0, 'command_count', 'commandCount'),
    consumedTotal: pickNumber(row, 0, 'consumed_total', 'consumedTotal'),
  }
}

function mapDiner(dto: unknown): Diner {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    sessionId: pickString(row, 'session_id', 'sessionId'),
    name: pickString(row, 'name'),
    accountId: pickNullable(row, 'account_id', 'accountId'),
  }
}

export function mapAccount(dto: unknown): Account {
  const row = asRecord(dto)
  const status = pickString(row, 'status')
  return {
    id: pickString(row, 'id'),
    sessionId: pickString(row, 'session_id', 'sessionId'),
    tableId: pickString(row, 'table_id', 'tableId'),
    name: pickString(row, 'name'),
    dinerCount: pickNumber(row, 0, 'diner_count', 'dinerCount'),
    assignedDinerIds: stringList(row.assigned_diner_ids ?? row.assignedDinerIds),
    status: ACCOUNT_STATUSES.includes(status as Account['status']) ? (status as Account['status']) : 'OPEN',
    subtotal: pickNumber(row, 0, 'subtotal'),
    taxAmount: pickNumber(row, 0, 'tax_amount', 'taxAmount'),
    serviceCharge: pickNumber(row, 0, 'service_charge', 'serviceCharge'),
    total: pickNumber(row, 0, 'total'),
    paidAmount: pickNumber(row, 0, 'paid_amount', 'paidAmount'),
    pendingBalance: pickNumber(row, 0, 'pending_balance', 'pendingBalance'),
    isGeneral: pickBool(row, false, 'is_general', 'isGeneral'),
  }
}

function mapAllocation(dto: unknown): AccountItemAllocation {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    accountId: pickString(row, 'account_id', 'accountId'),
    orderItemId: pickString(row, 'order_item_id', 'orderItemId'),
    quantity: pickNumber(row, 0, 'quantity'),
    amount: pickNumber(row, 0, 'amount'),
  }
}

function mapModifier(dto: unknown): OrderItem['modifiers'][number] {
  const row = asRecord(dto)
  return {
    groupId: pickString(row, 'group_id', 'groupId'),
    groupName: pickString(row, 'group_name', 'groupName'),
    optionId: pickString(row, 'option_id', 'optionId'),
    optionName: pickString(row, 'option_name', 'optionName'),
    priceDelta: pickNumber(row, 0, 'price_delta', 'priceDelta'),
  }
}

export function mapOrderItem(dto: unknown): OrderItem {
  const row = asRecord(dto)
  const status = pickString(row, 'status')
  return {
    id: pickString(row, 'id'),
    orderId: pickString(row, 'order_id', 'orderId'),
    accountId: pickString(row, 'account_id', 'accountId'),
    productId: pickString(row, 'product_id', 'productId'),
    productName: pickString(row, 'product_name', 'productName'),
    productImageUrl: pickNullable(row, 'product_image_url', 'productImageUrl'),
    kitchenAreaId: pickString(row, 'kitchen_area_id', 'kitchenAreaId'),
    kitchenAreaName: pickString(row, 'kitchen_area_name', 'kitchenAreaName'),
    kitchenAreaColor: pickString(row, 'kitchen_area_color', 'kitchenAreaColor') || 'slate',
    unitPrice: pickNumber(row, 0, 'unit_price', 'unitPrice'),
    quantity: pickNumber(row, 1, 'quantity'),
    lineTotal: pickNumber(row, 0, 'line_total', 'lineTotal'),
    modifiers: asList(row.modifiers).map(mapModifier),
    removedIngredients: stringList(row.removed_ingredients ?? row.removedIngredients),
    allergenIds: stringList(row.allergen_ids ?? row.allergenIds),
    allergenWarning: pickBool(row, false, 'allergen_warning', 'allergenWarning'),
    allergenAcknowledged: pickBool(row, false, 'allergen_acknowledged', 'allergenAcknowledged'),
    notes: pickString(row, 'notes'),
    status: ORDER_ITEM_STATUSES.includes(status as OrderItem['status']) ? (status as OrderItem['status']) : 'PENDING',
    sentAt: pickNullable(row, 'sent_at', 'sentAt'),
    startedAt: pickNullable(row, 'started_at', 'startedAt'),
    readyAt: pickNullable(row, 'ready_at', 'readyAt'),
    servedAt: pickNullable(row, 'served_at', 'servedAt'),
    cancelledAt: pickNullable(row, 'cancelled_at', 'cancelledAt'),
    cancellationReasonId: pickNullable(row, 'cancellation_reason_id', 'cancellationReasonId'),
    cancellationReasonName: pickNullable(row, 'cancellation_reason_name', 'cancellationReasonName'),
    cancellationNote: pickNullable(row, 'cancellation_note', 'cancellationNote'),
    startedQty: pickNumber(row, 0, 'started_qty', 'startedQty'),
    preparedQty: pickNumber(row, 0, 'prepared_qty', 'preparedQty'),
    releasedQty: pickNumber(row, 0, 'released_qty', 'releasedQty'),
    servedQty: pickNumber(row, 0, 'served_qty', 'servedQty'),
    toPrepareQty: pickNumber(row, Math.max(0, pickNumber(row, 1, 'quantity') - pickNumber(row, 0, 'prepared_qty', 'preparedQty')), 'to_prepare_qty', 'toPrepareQty'),
    toReleaseQty: pickNumber(row, 0, 'to_release_qty', 'toReleaseQty'),
    toServeQty: pickNumber(row, 0, 'to_serve_qty', 'toServeQty'),
    serviceMode: pickString(row, 'service_mode', 'serviceMode') === 'AS_READY' ? 'AS_READY' : pickString(row, 'service_mode', 'serviceMode') === 'COORDINATED' ? 'COORDINATED' : null,
    serviceCourse: pickNullable(row, 'service_course', 'serviceCourse'),
  }
}

export function mapOrder(dto: unknown): Order {
  const row = asRecord(dto)
  const items = asList(row.items).map(mapOrderItem)
  const rawStatus = pickString(row, 'status')
  const sentLike = items.some((item) => item.status !== 'DRAFT' && item.status !== 'CANCELLED')
  const status: Order['status'] = ORDER_LIFECYCLE_STATUSES.includes(rawStatus as Order['status'])
    ? rawStatus === 'DRAFT' && sentLike
      ? 'SENT'
      : (rawStatus as Order['status'])
    : sentLike
      ? 'SENT'
      : 'DRAFT'
  return {
    id: pickString(row, 'id'),
    number: pickNumber(row, 0, 'number'),
    sessionId: pickString(row, 'session_id', 'sessionId'),
    tableId: pickString(row, 'table_id', 'tableId'),
    status,
    notes: pickString(row, 'notes'),
    createdAt: pickString(row, 'created_at', 'createdAt'),
    sentAt: pickNullable(row, 'sent_at', 'sentAt'),
    serviceMode: parseOrderServiceMode(pickString(row, 'service_mode', 'serviceMode') || null),
    items,
  }
}

export function mapPayment(dto: unknown): Payment {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    accountId: pickString(row, 'account_id', 'accountId'),
    paymentMethodId: pickString(row, 'payment_method_id', 'paymentMethodId'),
    paymentMethodName: pickString(row, 'payment_method_name', 'paymentMethodName'),
    amount: pickNumber(row, 0, 'amount'),
    receivedAmount: pickNumber(row, 0, 'received_amount', 'receivedAmount'),
    changeAmount: pickNumber(row, 0, 'change_amount', 'changeAmount'),
    reference: pickNullable(row, 'reference'),
    userName: pickNullable(row, 'user_name', 'userName'),
    createdAt: pickString(row, 'created_at', 'createdAt'),
  }
}

export function mapTableList(dto: unknown): Table[] {
  return asList(dto).map(mapTable)
}

export function mapServiceSnapshot(dto: unknown): TableServiceSnapshot {
  const row = asRecord(dto)
  return {
    table: mapTable(row.table ?? dto),
    session: mapSession(row.session),
    diners: asList(row.diners).map(mapDiner),
    accounts: asList(row.accounts).map(mapAccount),
    allocations: asList(row.allocations).map(mapAllocation),
    orders: asList(row.orders).map(mapOrder),
    payments: asList(row.payments).map(mapPayment),
    taxPercent: pickNumber(row, 18, 'tax_percent', 'taxPercent'),
    includeTaxInPrices: pickBool(row, true, 'include_tax_in_prices', 'includeTaxInPrices'),
    serviceChargePercent: pickNumber(row, 0, 'service_charge_percent', 'serviceChargePercent'),
  }
}

function mapCatalogProduct(dto: unknown): Product {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    description: pickString(row, 'description'),
    price: pickNumber(row, 0, 'price'),
    categoryId: pickString(row, 'category_id', 'categoryId'),
    categoryName: pickString(row, 'category_name', 'categoryName'),
    kitchenAreaId: pickString(row, 'kitchen_area_id', 'kitchenAreaId'),
    kitchenAreaName: pickString(row, 'kitchen_area_name', 'kitchenAreaName'),
    kitchenAreaColor: pickString(row, 'kitchen_area_color', 'kitchenAreaColor') || 'slate',
    imageUrl: pickNullable(row, 'image_url', 'imageUrl', 'image'),
    available: pickBool(row, true, 'available', 'is_available', 'isAvailable'),
    timeMinutes: pickNumber(row, 0, 'time_minutes', 'timeMinutes'),
    allergenIds: stringList(row.allergen_ids ?? row.allergenIds),
    modifierGroupIds: stringList(row.modifier_group_ids ?? row.modifierGroupIds),
  }
}

function mapCatalogCategory(dto: unknown): ProductCategory {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    shortName: pickString(row, 'short_name', 'shortName') || pickString(row, 'name'),
  }
}

function mapCatalogModifierGroup(dto: unknown): ProductModifierGroup {
  const row = asRecord(dto)
  const selection = pickString(row, 'selection')
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    dishModifierName: pickString(row, 'dish_modifier_name', 'dishModifierName') || pickString(row, 'name'),
    selection: selection === 'multiple' ? 'multiple' : 'single',
    required: pickBool(row, false, 'required', 'is_required', 'isRequired'),
    maxSelect: (() => {
      const value = pickNumber(row, 0, 'max_select', 'maxSelect', 'max_selections')
      return value > 0 ? value : null
    })(),
    options: asList(row.options ?? row.modifiers).map((option) => {
      const optionRow = asRecord(option)
      return {
        id: pickString(optionRow, 'id'),
        name: pickString(optionRow, 'name'),
        priceDelta: pickNumber(optionRow, 0, 'price_delta', 'priceDelta', 'price_adjustment'),
      }
    }),
  }
}

function mapCatalogAllergen(dto: unknown): Allergen {
  const row = asRecord(dto)
  const code = pickString(row, 'code')
  const rawName = pickString(row, 'name')
  const name = spanishAllergenName(rawName, code)
  return {
    id: pickString(row, 'id'),
    code,
    name,
    containsLabel: pickString(row, 'contains_label', 'containsLabel') || name,
  }
}

function mapKitchenAreaRef(dto: unknown): KitchenAreaRef {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    color: pickString(row, 'color') || 'slate',
    targetTimeMinutes: pickNumber(row, 15, 'target_time_minutes', 'targetTimeMinutes'),
  }
}

export function mapCatalog(dto: unknown): ProductCatalog {
  const row = asRecord(dto)
  return {
    products: asList(row.products).map(mapCatalogProduct),
    categories: asList(row.categories).map(mapCatalogCategory),
    modifierGroups: asList(row.modifier_groups ?? row.modifierGroups).map(mapCatalogModifierGroup),
    allergens: asList(row.allergens).map(mapCatalogAllergen),
    kitchenAreas: asList(row.kitchen_areas ?? row.kitchenAreas).map(mapKitchenAreaRef),
  }
}

function mapPreBillModifiers(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return item
      const row = asRecord(item)
      return pickString(row, 'option_name', 'optionName', 'modifier_name', 'modifierName', 'name')
    })
    .filter((name) => name.length > 0)
}

export function mapPreBill(dto: unknown): PreBill {
  const row = asRecord(dto)
  return {
    accountId: pickString(row, 'account_id', 'accountId'),
    accountName: pickString(row, 'account_name', 'accountName'),
    tableCode: pickString(row, 'table_code', 'tableCode'),
    dinerCount: pickNumber(row, 0, 'diner_count', 'dinerCount'),
    items: asList(row.items).map((itemDto) => {
      const item = asRecord(itemDto)
      const quantity = pickNumber(item, 0, 'quantity')
      const unitPrice = pickNumber(item, 0, 'unit_price', 'unitPrice')
      const mappedTotal = pickNumber(item, Number.NaN, 'line_total', 'lineTotal')
      return {
        orderItemId: pickString(item, 'order_item_id', 'orderItemId'),
        name: pickString(item, 'name') || 'Producto',
        quantity,
        unitPrice,
        lineTotal: Number.isFinite(mappedTotal) ? mappedTotal : quantity * unitPrice,
        modifiers: mapPreBillModifiers(item.modifiers),
      }
    }),
    subtotal: pickNumber(row, 0, 'subtotal'),
    taxPercent: pickNumber(row, 0, 'tax_percent', 'taxPercent'),
    taxAmount: pickNumber(row, 0, 'tax_amount', 'taxAmount'),
    includeTaxInPrices: pickBool(row, true, 'include_tax_in_prices', 'includeTaxInPrices'),
    serviceChargePercent: pickNumber(row, 0, 'service_charge_percent', 'serviceChargePercent'),
    serviceCharge: pickNumber(row, 0, 'service_charge', 'serviceCharge'),
    total: pickNumber(row, 0, 'total'),
    paidAmount: pickNumber(row, 0, 'paid_amount', 'paidAmount'),
    pendingBalance: pickNumber(row, 0, 'pending_balance', 'pendingBalance'),
    generatedAt: pickString(row, 'generated_at', 'generatedAt'),
  }
}

export function mapCloseTableResult(dto: unknown): { session: TableSession; table: Table } {
  const row = asRecord(dto)
  const session = mapSession(row.session)
  return {
    session: session ?? {
      id: '',
      tableId: '',
      waiterId: '',
      waiterName: '',
      dinerCount: 0,
      notes: '',
      serviceMode: 'COORDINATED',
      openedAt: '',
      closedAt: null,
      status: 'CLOSED',
      commandCount: 0,
      consumedTotal: 0,
    },
    table: mapTable(row.table),
  }
}
