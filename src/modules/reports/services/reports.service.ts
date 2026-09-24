import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import type { ApiResponse } from '@/types/api.types'
import { asRecord, pickString } from '@/modules/tables/utils/records'
import { filtersToQuery } from '@/modules/reports/utils/reportFilters'
import { EMPTY_OVERVIEW } from '@/modules/reports/types/reports.types'
import type {
  KitchenCaseRow,
  PaymentRow,
  ProductRankRow,
  ReportFilters,
  ReportOverview,
  ReportPage,
  SaleRow,
  WasteRow,
} from '@/modules/reports/types/reports.types'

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

function pickNullableNumber(row: Record<string, unknown>, ...keys: string[]): number | null {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  }
  return null
}

function kpi(row: Record<string, unknown>, fallbackLabel: string) {
  return {
    label: pickString(row, 'label') || fallbackLabel,
    description: pickString(row, 'description'),
    value: pickNumber(row, 0, 'value'),
    previousValue: pickNullableNumber(row, 'previous_value', 'previousValue'),
    changePercent: pickNullableNumber(row, 'change_percent', 'changePercent'),
    changeLabel: pickString(row, 'change_label', 'changeLabel') || null,
    available: row.available === undefined ? true : pickBool(row, 'available', true),
    reason: pickString(row, 'reason') || null,
    attendances: pickNumber(row, 0, 'attendances'),
  }
}

function mapOverview(dto: unknown): ReportOverview {
  const row = asRecord(dto)
  const period = asRecord(row.period)
  const restaurant = asRecord(row.restaurant)
  const recognition = asRecord(row.recognition)
  const kpis = asRecord(row.kpis)
  const payments = asRecord(row.payments)
  const products = asRecord(row.products)
  const kitchen = asRecord(row.kitchen)
  const stock = asRecord(row.stock)
  const wastes = asRecord(row.wastes)
  return {
    generatedAt: pickString(row, 'generated_at', 'generatedAt'),
    period: {
      preset: (pickString(period, 'preset') as ReportOverview['period']['preset']) || 'today',
      timezone: pickString(period, 'timezone') || 'America/Lima',
      from: pickString(period, 'from'),
      to: pickString(period, 'to'),
      previousFrom: pickString(period, 'previous_from', 'previousFrom'),
      previousTo: pickString(period, 'previous_to', 'previousTo'),
      label: pickString(period, 'label'),
      previousLabel: pickString(period, 'previous_label', 'previousLabel'),
      incomplete: pickBool(period, 'incomplete'),
      incompleteReason: pickString(period, 'incomplete_reason', 'incompleteReason') || null,
      grain: pickString(period, 'grain') === 'date' ? 'date' : 'hour',
      compare: pickBool(period, 'compare'),
    },
    restaurant: {
      currency: pickString(restaurant, 'currency') || 'PEN',
      currencySymbol: pickString(restaurant, 'currency_symbol', 'currencySymbol') || 'S/',
      taxIncluded: restaurant.tax_included === false || restaurant.taxIncluded === false ? false : true,
      taxPercent: pickNumber(restaurant, 18, 'tax_percent', 'taxPercent'),
    },
    recognition: {
      event: pickString(recognition, 'event'),
      amountBasis: pickString(recognition, 'amount_basis', 'amountBasis'),
      ticketBasis: pickString(recognition, 'ticket_basis', 'ticketBasis'),
      collectedBasis: pickString(recognition, 'collected_basis', 'collectedBasis'),
      receivedBasis: pickString(recognition, 'received_basis', 'receivedBasis'),
    },
    kpis: {
      sales: kpi(asRecord(kpis.sales), 'Ventas del período'),
      collected: kpi(asRecord(kpis.collected), 'Cobrado de esas ventas'),
      balance: kpi(asRecord(kpis.balance), 'Saldo de esas ventas'),
      ticket: kpi(asRecord(kpis.ticket), 'Ticket por atención'),
    },
    series: asRecordList(row.series).map((item) => ({
      key: pickString(item, 'key'),
      label: pickString(item, 'label'),
      amount: pickNumber(item, 0, 'amount'),
      attendances: pickNumber(item, 0, 'attendances'),
    })),
    payments: {
      scope: pickString(payments, 'scope') === 'received_in_period' ? 'received_in_period' : 'selected_sales',
      scopeLabel: pickString(payments, 'scope_label', 'scopeLabel'),
      total: pickNumber(payments, 0, 'total'),
      methods: asRecordList(payments.methods).map((item) => ({
        paymentMethodId: pickString(item, 'payment_method_id', 'paymentMethodId') || null,
        code: pickString(item, 'code') || null,
        name: pickString(item, 'name'),
        amount: pickNumber(item, 0, 'amount'),
        sharePercent: pickNumber(item, 0, 'share_percent', 'sharePercent'),
        count: pickNumber(item, 0, 'count'),
      })),
    },
    products: {
      items: asRecordList(products.items).map(mapProduct),
      totalAmount: pickNumber(products, 0, 'total_amount', 'totalAmount'),
      totalQuantity: pickNumber(products, 0, 'total_quantity', 'totalQuantity'),
      categories: asRecordList(products.categories).map((item) => ({
        id: pickString(item, 'id'),
        name: pickString(item, 'name'),
      })),
    },
    kitchen: {
      prep: mapKitchenMetric(asRecord(kitchen.prep)),
      handoff: mapKitchenMetric(asRecord(kitchen.handoff)),
      overTarget: {
        available: pickBool(asRecord(kitchen.over_target ?? kitchen.overTarget), 'available'),
        quantity: pickNullableNumber(asRecord(kitchen.over_target ?? kitchen.overTarget), 'quantity'),
        percent: pickNullableNumber(asRecord(kitchen.over_target ?? kitchen.overTarget), 'percent'),
        sampleQuantity: pickNumber(asRecord(kitchen.over_target ?? kitchen.overTarget), 0, 'sample_quantity', 'sampleQuantity'),
        reason: pickString(asRecord(kitchen.over_target ?? kitchen.overTarget), 'reason') || null,
      },
      areas: asRecordList(kitchen.areas).map((item) => ({
        id: pickString(item, 'id') || null,
        name: pickString(item, 'name'),
        prepMinutes: pickNullableNumber(item, 'prep_minutes', 'prepMinutes'),
        handoffMinutes: pickNullableNumber(item, 'handoff_minutes', 'handoffMinutes'),
        sampleQuantity: pickNumber(item, 0, 'sample_quantity', 'sampleQuantity'),
      })),
      areaOptions: asRecordList(kitchen.area_options ?? kitchen.areaOptions).map((item) => ({
        id: pickString(item, 'id'),
        name: pickString(item, 'name'),
      })),
    },
    stock: {
      current: pickBool(stock, 'current', true),
      notice: pickString(stock, 'notice'),
      items: asRecordList(stock.items).map((item) => ({
        id: pickString(item, 'id'),
        name: pickString(item, 'name'),
        category: pickString(item, 'category'),
        stock: pickNumber(item, 0, 'stock'),
        minStock: pickNumber(item, 0, 'min_stock', 'minStock'),
        unit: pickString(item, 'unit'),
        level: (pickString(item, 'level') as StockLevelSafe) || 'above',
        levelLabel: pickString(item, 'level_label', 'levelLabel'),
      })),
      outCount: pickNumber(stock, 0, 'out_count', 'outCount'),
      belowCount: pickNumber(stock, 0, 'below_count', 'belowCount'),
    },
    wastes: {
      available: pickBool(wastes, 'available', true),
      amount: pickNumber(wastes, 0, 'amount'),
      count: pickNumber(wastes, 0, 'count'),
      notice: pickString(wastes, 'notice'),
      byReason: asRecordList(wastes.by_reason ?? wastes.byReason).map((item) => ({
        wasteReasonId: pickString(item, 'waste_reason_id', 'wasteReasonId') || null,
        name: pickString(item, 'name'),
        count: pickNumber(item, 0, 'count'),
        amount: pickNumber(item, 0, 'amount'),
      })),
      topIngredients: asRecordList(wastes.top_ingredients ?? wastes.topIngredients).map((item) => ({
        ingredientId: pickString(item, 'ingredient_id', 'ingredientId') || null,
        name: pickString(item, 'name'),
        amount: pickNumber(item, 0, 'amount'),
        quantity: pickNumber(item, 0, 'quantity'),
      })),
      stockCount: pickNumber(wastes, 0, 'stock_count', 'stockCount'),
      preparationCount: pickNumber(wastes, 0, 'preparation_count', 'preparationCount'),
      percentOfSales: pickNullableNumber(wastes, 'percent_of_sales', 'percentOfSales'),
    },
  }
}

type StockLevelSafe = 'out' | 'below' | 'at' | 'above'

function mapKitchenMetric(row: Record<string, unknown>) {
  return {
    available: pickBool(row, 'available'),
    minutes: pickNullableNumber(row, 'minutes'),
    sampleQuantity: pickNumber(row, 0, 'sample_quantity', 'sampleQuantity'),
    reason: pickString(row, 'reason') || null,
  }
}

function asRecordList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map((item) => asRecord(item)) : []
}

function mapProduct(item: Record<string, unknown>): ProductRankRow {
  return {
    productId: pickString(item, 'product_id', 'productId') || null,
    name: pickString(item, 'name'),
    categoryId: pickString(item, 'category_id', 'categoryId') || null,
    categoryName: pickString(item, 'category_name', 'categoryName'),
    quantity: pickNumber(item, 0, 'quantity'),
    amount: pickNumber(item, 0, 'amount'),
    sharePercent: pickNumber(item, 0, 'share_percent', 'sharePercent'),
    isOthers: pickBool(item, 'is_others') || pickBool(item, 'isOthers'),
  }
}

function mapPage<T>(dto: unknown, mapItem: (row: Record<string, unknown>) => T): ReportPage<T> {
  const row = asRecord(dto)
  return {
    items: asRecordList(row.items).map(mapItem),
    total: pickNumber(row, 0, 'total'),
    page: pickNumber(row, 1, 'page'),
    pageSize: pickNumber(row, 20, 'page_size', 'pageSize'),
    totalPages: pickNumber(row, 1, 'total_pages', 'totalPages'),
    totalAmount: pickNumber(row, 0, 'total_amount', 'totalAmount'),
  }
}

function mapSale(row: Record<string, unknown>): SaleRow {
  return {
    id: pickString(row, 'id'),
    saleNumber: pickString(row, 'sale_number', 'saleNumber'),
    accountId: pickString(row, 'account_id', 'accountId'),
    accountName: pickString(row, 'account_name', 'accountName'),
    sessionId: pickString(row, 'session_id', 'sessionId') || null,
    tableId: pickString(row, 'table_id', 'tableId') || null,
    tableName: pickString(row, 'table_name', 'tableName'),
    status: pickString(row, 'status'),
    statusLabel: pickString(row, 'status_label', 'statusLabel'),
    recognizedAt: pickString(row, 'recognized_at', 'recognizedAt'),
    subtotal: pickNumber(row, 0, 'subtotal'),
    taxAmount: pickNumber(row, 0, 'tax_amount', 'taxAmount'),
    discountAmount: pickNumber(row, 0, 'discount_amount', 'discountAmount'),
    total: pickNumber(row, 0, 'total'),
    collected: pickNumber(row, 0, 'collected'),
    balance: pickNumber(row, 0, 'balance'),
  }
}

function mapPayment(row: Record<string, unknown>): PaymentRow {
  return {
    id: pickString(row, 'id'),
    createdAt: pickString(row, 'created_at', 'createdAt') || null,
    paymentMethodId: pickString(row, 'payment_method_id', 'paymentMethodId') || null,
    methodName: pickString(row, 'method_name', 'methodName'),
    amount: pickNumber(row, 0, 'amount'),
    receivedAmount: pickNumber(row, 0, 'received_amount', 'receivedAmount'),
    changeAmount: pickNumber(row, 0, 'change_amount', 'changeAmount'),
    saleId: pickString(row, 'sale_id', 'saleId') || null,
    saleNumber: pickString(row, 'sale_number', 'saleNumber') || null,
    accountId: pickString(row, 'account_id', 'accountId'),
    accountName: pickString(row, 'account_name', 'accountName'),
    tableId: pickString(row, 'table_id', 'tableId') || null,
    reference: pickString(row, 'reference') || null,
    userName: pickString(row, 'user_name', 'userName') || null,
  }
}

function mapKitchenCase(row: Record<string, unknown>): KitchenCaseRow {
  return {
    id: pickString(row, 'id'),
    orderId: pickString(row, 'order_id', 'orderId'),
    orderNumber: pickString(row, 'order_number', 'orderNumber'),
    tableId: pickString(row, 'table_id', 'tableId') || null,
    tableName: pickString(row, 'table_name', 'tableName'),
    productName: pickString(row, 'product_name', 'productName'),
    areaId: pickString(row, 'area_id', 'areaId') || null,
    areaName: pickString(row, 'area_name', 'areaName'),
    quantity: pickNumber(row, 0, 'quantity'),
    prepMinutes: pickNullableNumber(row, 'prep_minutes', 'prepMinutes'),
    handoffMinutes: pickNullableNumber(row, 'handoff_minutes', 'handoffMinutes'),
    serviceMode: pickString(row, 'service_mode', 'serviceMode') || null,
    status: pickString(row, 'status'),
    overTarget: pickBool(row, 'over_target') || pickBool(row, 'overTarget'),
    targetMinutes: pickNullableNumber(row, 'target_minutes', 'targetMinutes'),
    coordinationNote: pickString(row, 'coordination_note', 'coordinationNote') || null,
  }
}

function mapWaste(row: Record<string, unknown>): WasteRow {
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    createdAt: pickString(row, 'created_at', 'createdAt') || null,
    origin: pickString(row, 'origin'),
    originLabel: pickString(row, 'origin_label', 'originLabel'),
    affectsStock: pickBool(row, 'affects_stock') || pickBool(row, 'affectsStock'),
    ingredientId: pickString(row, 'ingredient_id', 'ingredientId') || null,
    ingredientName: pickString(row, 'ingredient_name', 'ingredientName'),
    quantity: pickNumber(row, 0, 'quantity'),
    unit: pickString(row, 'unit'),
    reasonName: pickString(row, 'reason_name', 'reasonName'),
    totalCost: pickNumber(row, 0, 'total_cost', 'totalCost'),
    userId: pickString(row, 'user_id', 'userId') || null,
    userName: pickString(row, 'user_name', 'userName') || null,
    orderItemId: pickString(row, 'order_item_id', 'orderItemId') || null,
  }
}

async function downloadExport(section: string, filters: ReportFilters, extra?: Record<string, string>) {
  const response = await httpClient.get<Blob>(`${API_ENDPOINTS.reports}/export/${section}`, {
    params: { ...filtersToQuery(filters), ...extra },
    responseType: 'blob',
    timeout: 60_000,
  })
  const payload = response.data
  if (payload.type.includes('json')) {
    const text = await payload.text()
    let message = 'No se pudo exportar el reporte.'
    try {
      const parsed = JSON.parse(text) as { message?: string }
      if (parsed.message) message = parsed.message
    } catch {
      /* keep fallback */
    }
    throw new Error(message)
  }
  const url = URL.createObjectURL(payload)
  const link = document.createElement('a')
  link.href = url
  link.download = `reporte-${section}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export const reportsService = {
  async overview(filters: ReportFilters): Promise<ReportOverview> {
    if (env.useMocks) return { ...EMPTY_OVERVIEW, generatedAt: new Date().toISOString() }
    const { data } = await httpClient.get<ApiResponse<unknown>>(API_ENDPOINTS.reportsOverview, {
      params: filtersToQuery(filters),
      timeout: 60_000,
    })
    return mapOverview(data.data)
  },
  async sales(filters: ReportFilters, extra: Record<string, string | number | boolean> = {}) {
    if (env.useMocks) return mapPage({ items: [], total: 0, page: 1, page_size: 20, total_pages: 1, total_amount: 0 }, mapSale)
    const { data } = await httpClient.get<ApiResponse<unknown>>(API_ENDPOINTS.reportsSales, {
      params: { ...filtersToQuery(filters), ...extra },
      timeout: 60_000,
    })
    return mapPage(data.data, mapSale)
  },
  async payments(filters: ReportFilters, extra: Record<string, string | number | boolean> = {}) {
    if (env.useMocks) return { ...mapPage({ items: [], total: 0, page: 1, page_size: 20, total_pages: 1, total_amount: 0 }, mapPayment), scopeLabel: 'Cobros de las ventas seleccionadas', methods: [] }
    const { data } = await httpClient.get<ApiResponse<unknown>>(API_ENDPOINTS.reportsPayments, {
      params: { ...filtersToQuery(filters), ...extra },
      timeout: 60_000,
    })
    const page = mapPage(data.data, mapPayment)
    const row = asRecord(data.data)
    return { ...page, scopeLabel: pickString(row, 'scope_label', 'scopeLabel'), methods: asRecordList(row.methods) }
  },
  async products(filters: ReportFilters, extra: Record<string, string | number | boolean> = {}) {
    if (env.useMocks) return { ...mapPage({ items: [], total: 0, page: 1, page_size: 20, total_pages: 1, total_amount: 0 }, mapProduct), categories: [] as { id: string; name: string }[], sort: 'amount' }
    const { data } = await httpClient.get<ApiResponse<unknown>>(API_ENDPOINTS.reportsProducts, {
      params: { ...filtersToQuery(filters), ...extra },
      timeout: 60_000,
    })
    const row = asRecord(data.data)
    return {
      ...mapPage(data.data, mapProduct),
      categories: asRecordList(row.categories).map((item) => ({ id: pickString(item, 'id'), name: pickString(item, 'name') })),
      sort: pickString(row, 'sort') || 'amount',
    }
  },
  async kitchen(filters: ReportFilters, extra: Record<string, string | number | boolean> = {}) {
    if (env.useMocks) return { ...mapPage({ items: [], total: 0, page: 1, page_size: 20, total_pages: 1, total_amount: 0 }, mapKitchenCase), metrics: EMPTY_OVERVIEW.kitchen }
    const { data } = await httpClient.get<ApiResponse<unknown>>(API_ENDPOINTS.reportsKitchen, {
      params: { ...filtersToQuery(filters), ...extra },
      timeout: 60_000,
    })
    const row = asRecord(data.data)
    return { ...mapPage(data.data, mapKitchenCase), metrics: mapOverview({ kitchen: row.metrics }).kitchen }
  },
  async wastes(filters: ReportFilters, extra: Record<string, string | number | boolean> = {}) {
    if (env.useMocks) return { ...mapPage({ items: [], total: 0, page: 1, page_size: 20, total_pages: 1, total_amount: 0 }, mapWaste), summary: EMPTY_OVERVIEW.wastes }
    const { data } = await httpClient.get<ApiResponse<unknown>>(API_ENDPOINTS.reportsWastes, {
      params: { ...filtersToQuery(filters), ...extra },
      timeout: 60_000,
    })
    const row = asRecord(data.data)
    return { ...mapPage(data.data, mapWaste), summary: mapOverview({ wastes: row.summary }).wastes }
  },
  export: downloadExport,
}
