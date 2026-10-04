import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import type { ApiResponse } from '@/types/api.types'
import { asRecord, asRecordList, pickString } from '@/modules/tables/utils/records'
import type {
  ConsumptionSource,
  InventoryMeta,
  InventoryPage,
  KardexFilters,
  KardexPage,
  KardexRow,
  RegisterAdjustmentPayload,
  RegisterReceiptPayload,
  RegisterWastePayload,
  ReverseMovementPayload,
  StockFilters,
  StockLevel,
  StockRow,
  WasteFilters,
  WasteOrigin,
  WasteRow,
} from '@/modules/inventory/types/inventory.types'

function pickNumber(row: Record<string, unknown>, fallback: number, ...keys: string[]): number {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  }
  return fallback
}

function pickBool(row: Record<string, unknown>, key: string, fallback = false): boolean {
  const value = row[key]
  return typeof value === 'boolean' ? value : fallback
}

function mapPage<T>(dto: unknown, mapItem: (row: Record<string, unknown>) => T): InventoryPage<T> {
  const row = asRecord(dto)
  return {
    items: asRecordList(row.items).map(mapItem),
    total: pickNumber(row, 0, 'total'),
    page: pickNumber(row, 1, 'page'),
    pageSize: pickNumber(row, 20, 'page_size', 'pageSize'),
    totalPages: pickNumber(row, 1, 'total_pages', 'totalPages'),
  }
}

function mapStock(row: Record<string, unknown>): StockRow {
  const level = pickString(row, 'level')
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
    category: pickString(row, 'category'),
    unit: pickString(row, 'unit') || 'und',
    stockRegistered: pickNumber(row, 0, 'stock_registered', 'stockRegistered'),
    minStock: pickNumber(row, 0, 'min_stock', 'minStock'),
    averageCost: pickNumber(row, 0, 'average_cost', 'averageCost'),
    level: (['out', 'below', 'at', 'above'].includes(level) ? level : 'above') as StockLevel,
    levelLabel: pickString(row, 'level_label', 'levelLabel') || 'Sobre mínimo',
  }
}

function mapKardex(row: Record<string, unknown>): KardexRow {
  return {
    id: pickString(row, 'id'),
    occurredAt: pickString(row, 'occurred_at', 'occurredAt') || null,
    ingredientId: pickString(row, 'ingredient_id', 'ingredientId'),
    ingredientCode: pickString(row, 'ingredient_code', 'ingredientCode'),
    ingredientName: pickString(row, 'ingredient_name', 'ingredientName'),
    type: pickString(row, 'type'),
    reason: pickString(row, 'reason'),
    reasonLabel: pickString(row, 'reason_label', 'reasonLabel') || pickString(row, 'reason'),
    quantity: pickNumber(row, 0, 'quantity'),
    unit: pickString(row, 'unit') || 'und',
    stockBefore: pickNumber(row, 0, 'stock_before', 'stockBefore'),
    stockAfter: pickNumber(row, 0, 'stock_after', 'stockAfter'),
    unitCost: pickNumber(row, 0, 'unit_cost', 'unitCost'),
    totalCost: pickNumber(row, 0, 'total_cost', 'totalCost'),
    userId: pickString(row, 'user_id', 'userId') || null,
    userName: pickString(row, 'user_name', 'userName') || null,
    document: pickString(row, 'document'),
    notes: pickString(row, 'notes') || null,
    reversedMovementId: pickString(row, 'reversed_movement_id', 'reversedMovementId') || null,
    isReversed: pickBool(row, 'is_reversed') || pickBool(row, 'isReversed'),
  }
}

function mapWaste(row: Record<string, unknown>): WasteRow {
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code') || null,
    occurredAt: pickString(row, 'occurred_at', 'occurredAt') || null,
    ingredientId: pickString(row, 'ingredient_id', 'ingredientId'),
    ingredientName: pickString(row, 'ingredient_name', 'ingredientName'),
    quantity: pickNumber(row, 0, 'quantity'),
    unit: pickString(row, 'unit') || 'und',
    origin: pickString(row, 'origin') === 'PREPARATION' ? 'PREPARATION' : 'STOCK',
    affectsStock: pickBool(row, 'affects_stock') || pickBool(row, 'affectsStock'),
    effectLabel: pickString(row, 'effect_label', 'effectLabel') || (pickBool(row, 'affects_stock', true) ? 'Salida de stock' : 'Sin nueva salida'),
    reason: pickString(row, 'reason'),
    userId: pickString(row, 'user_id', 'userId') || null,
    userName: pickString(row, 'user_name', 'userName') || null,
    unitCost: pickNumber(row, 0, 'unit_cost', 'unitCost'),
    totalCost: pickNumber(row, 0, 'total_cost', 'totalCost'),
    stockBefore: row.stock_before == null && row.stockBefore == null ? null : pickNumber(row, 0, 'stock_before', 'stockBefore'),
    stockAfter: row.stock_after == null && row.stockAfter == null ? null : pickNumber(row, 0, 'stock_after', 'stockAfter'),
    notes: pickString(row, 'notes') || null,
    sourceMovementId: pickString(row, 'source_movement_id', 'sourceMovementId') || null,
    orderItemId: pickString(row, 'order_item_id', 'orderItemId') || null,
    orderNumber: pickString(row, 'order_number', 'orderNumber') || null,
  }
}

function mapMeta(dto: unknown): InventoryMeta {
  const row = asRecord(dto)
  return {
    categories: Array.isArray(row.categories) ? row.categories.filter((item): item is string => typeof item === 'string') : [],
    reasons: asRecordList(row.reasons).map((item) => ({
      value: pickString(item, 'value'),
      label: pickString(item, 'label'),
    })),
    wasteReasons: asRecordList(row.waste_reasons ?? row.wasteReasons).map((item) => ({
      id: pickString(item, 'id'),
      code: pickString(item, 'code'),
      name: pickString(item, 'name'),
      requiresNote: pickBool(item, 'requires_note') || pickBool(item, 'requiresNote'),
    })),
    adjustmentReasons: asRecordList(row.adjustment_reasons ?? row.adjustmentReasons).map((item) => ({
      id: pickString(item, 'id'),
      code: pickString(item, 'code'),
      name: pickString(item, 'name'),
    })),
    suppliers: asRecordList(row.suppliers).map((item) => ({
      id: pickString(item, 'id'),
      name: pickString(item, 'name'),
    })),
    receiptOrigins: asRecordList(row.receipt_origins ?? row.receiptOrigins).map((item) => ({
      value: pickString(item, 'value') === 'REPLENISHMENT' ? 'REPLENISHMENT' : 'PURCHASE',
      label: pickString(item, 'label') || pickString(item, 'value'),
    })),
    tracksLots: pickBool(row, 'tracks_lots') || pickBool(row, 'tracksLots'),
    supportsAttachments: pickBool(row, 'supports_attachments') || pickBool(row, 'supportsAttachments'),
    businessDate: pickString(row, 'business_date', 'businessDate'),
    ingredients: asRecordList(row.ingredients).map((item) => ({
      id: pickString(item, 'id'),
      code: pickString(item, 'code'),
      name: pickString(item, 'name'),
      unit: pickString(item, 'unit') || 'und',
      stockCurrent: pickNumber(item, 0, 'stock_current', 'stockCurrent'),
      averageCost: pickNumber(item, 0, 'average_cost', 'averageCost'),
    })),
    consumptionSources: asRecordList(row.consumption_sources ?? row.consumptionSources).map(mapSource),
    allowNegativeStock: pickBool(row, 'allow_negative_stock') || pickBool(row, 'allowNegativeStock'),
  }
}

function mapSource(row: Record<string, unknown>): ConsumptionSource {
  return {
    id: pickString(row, 'id'),
    ingredientId: pickString(row, 'ingredient_id', 'ingredientId'),
    ingredientName: pickString(row, 'ingredient_name', 'ingredientName'),
    unit: pickString(row, 'unit') || 'und',
    quantity: pickNumber(row, 0, 'quantity'),
    remainingQty: pickNumber(row, 0, 'remaining_qty', 'remainingQty'),
    unitCost: pickNumber(row, 0, 'unit_cost', 'unitCost'),
    orderItemId: pickString(row, 'order_item_id', 'orderItemId') || null,
    orderNumber: pickString(row, 'order_number', 'orderNumber') || null,
    productName: pickString(row, 'product_name', 'productName') || null,
    occurredAt: pickString(row, 'occurred_at', 'occurredAt') || null,
  }
}

async function getJson<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url, { params })
  return data.data
}

const apiRepository = {
  async stock(filters: StockFilters): Promise<InventoryPage<StockRow> & { asOf: string | null }> {
    const dto = await getJson<Record<string, unknown>>(API_ENDPOINTS.inventoryStock, {
      search: filters.search || undefined,
      category: filters.category || undefined,
      level: filters.level || undefined,
      page: filters.page,
      page_size: 20,
    })
    return { ...mapPage(dto, mapStock), asOf: pickString(asRecord(dto), 'as_of', 'asOf') || null }
  },
  async kardex(filters: KardexFilters): Promise<KardexPage> {
    const dto = await getJson<Record<string, unknown>>(API_ENDPOINTS.inventoryKardex, {
      search: filters.search || undefined,
      ingredient_id: filters.ingredientId || undefined,
      reason: filters.reason || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      page: filters.page,
      page_size: 20,
    })
    const opening = asRecord(asRecord(dto).opening_balance ?? asRecord(dto).openingBalance)
    return {
      ...mapPage(dto, mapKardex),
      openingBalance: Object.keys(opening).length
        ? {
            quantity: pickNumber(opening, 0, 'quantity'),
            asOf: pickString(opening, 'as_of', 'asOf'),
            ingredientId: pickString(opening, 'ingredient_id', 'ingredientId') || null,
          }
        : null,
    }
  },
  async wastes(filters: WasteFilters): Promise<InventoryPage<WasteRow>> {
    return mapPage(
      await getJson(API_ENDPOINTS.inventoryWastes, {
        search: filters.search || undefined,
        origin: filters.origin || undefined,
        page: filters.page,
        page_size: 20,
      }),
      mapWaste,
    )
  },
  async meta(): Promise<InventoryMeta> {
    return mapMeta(await getJson(API_ENDPOINTS.inventoryMeta))
  },
  async registerWaste(payload: RegisterWastePayload): Promise<WasteRow> {
    const { data } = await httpClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.inventoryWastes, {
      origin: payload.origin,
      ingredient_id: payload.ingredientId,
      source_movement_id: payload.sourceMovementId,
      quantity: payload.quantity,
      waste_reason_id: payload.wasteReasonId,
      notes: payload.notes,
      idempotency_key: payload.idempotencyKey,
    })
    return mapWaste(asRecord(data.data))
  },
  async reverse(id: string, payload: ReverseMovementPayload): Promise<KardexRow> {
    const { data } = await httpClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.inventoryMovementReverse(id), {
      notes: payload.notes,
      idempotency_key: payload.idempotencyKey,
    })
    return mapKardex(asRecord(data.data))
  },
  async registerReceipt(payload: RegisterReceiptPayload): Promise<KardexRow> {
    const { data } = await httpClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.inventoryReceipts, {
      occurred_on: payload.occurredOn,
      ingredient_id: payload.ingredientId,
      origin: payload.origin,
      supplier_id: payload.supplierId,
      document_reference: payload.documentReference,
      quantity: payload.quantity,
      unit_cost: payload.unitCost,
      notes: payload.notes,
      idempotency_key: payload.idempotencyKey,
    })
    return mapKardex(asRecord(data.data))
  },
  async registerAdjustment(payload: RegisterAdjustmentPayload): Promise<KardexRow> {
    const { data } = await httpClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.inventoryAdjustments, {
      occurred_on: payload.occurredOn,
      ingredient_id: payload.ingredientId,
      expected_stock: payload.expectedStock,
      counted_quantity: payload.countedQuantity,
      adjustment_reason_id: payload.adjustmentReasonId,
      document_reference: payload.documentReference,
      justification: payload.justification,
      idempotency_key: payload.idempotencyKey,
    })
    return mapKardex(asRecord(data.data))
  },
}

type InventoryRepository = typeof apiRepository

let mockSeed: InventoryPage<StockRow> & { asOf: string | null } | null = null

const mockRepository: InventoryRepository = {
  async stock() {
    return mockSeed ?? { items: [], total: 0, page: 1, pageSize: 20, totalPages: 1, asOf: null }
  },
  async kardex() {
    return { items: [], total: 0, page: 1, pageSize: 20, totalPages: 1, openingBalance: null }
  },
  async wastes() {
    return { items: [], total: 0, page: 1, pageSize: 20, totalPages: 1 }
  },
  async meta() {
    return {
      categories: [],
      reasons: [],
      wasteReasons: [],
      adjustmentReasons: [],
      suppliers: [],
      receiptOrigins: [],
      tracksLots: false,
      supportsAttachments: false,
      businessDate: '',
      ingredients: [],
      consumptionSources: [],
      allowNegativeStock: false,
    }
  },
  async registerWaste() {
    throw new Error('Los mocks de inventario no registran mermas.')
  },
  async reverse() {
    throw new Error('Los mocks de inventario no registran reversos.')
  },
  async registerReceipt() {
    throw new Error('Los mocks de inventario no registran ingresos.')
  },
  async registerAdjustment() {
    throw new Error('Los mocks de inventario no registran ajustes.')
  },
}

export const inventoryService: InventoryRepository = env.useMocks ? mockRepository : apiRepository

export function formatInventoryQty(value: number, unit?: string): string {
  const abs = Math.abs(value)
  const formatted = abs >= 10 || Number.isInteger(abs) ? abs.toFixed(2) : abs.toFixed(2)
  return unit ? `${value < 0 ? '−' : ''}${formatted} ${unit}` : `${value < 0 ? '−' : ''}${formatted}`
}

export function wasteOriginLabel(origin: WasteOrigin): string {
  return origin === 'PREPARATION' ? 'Preparación ya consumida' : 'Insumo en stock'
}

export function todayBusinessDate(fallback?: string): string {
  if (fallback && /^\d{4}-\d{2}-\d{2}$/.test(fallback)) return fallback
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function newIdempotencyKey(prefix: string): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${prefix}-${Date.now()}`
}

export function parseInventoryNumber(value: string): number {
  if (value.trim() === '') return Number.NaN
  return Number(value)
}
