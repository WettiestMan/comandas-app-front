export type ReportPreset = 'today' | 'yesterday' | 'last_7_days' | 'this_month' | 'custom'
export type PaymentScope = 'selected_sales' | 'received_in_period'
export type ReportView = 'overview' | 'sales' | 'payments' | 'products' | 'kitchen' | 'wastes'

export interface ReportFilters {
  preset: ReportPreset
  from: string
  to: string
  compare: boolean
  paymentScope: PaymentScope
}

export interface ReportPeriodInfo {
  preset: ReportPreset
  timezone: string
  from: string
  to: string
  previousFrom: string
  previousTo: string
  label: string
  previousLabel: string
  incomplete: boolean
  incompleteReason: string | null
  grain: 'hour' | 'date'
  compare: boolean
}

export interface MoneyKpi {
  label: string
  description: string
  value: number
  previousValue: number | null
  changePercent: number | null
  changeLabel: string | null
  available?: boolean
  reason?: string | null
  attendances?: number
}

export interface SeriesPoint {
  key: string
  label: string
  amount: number
  attendances: number
}

export interface PaymentMethodShare {
  paymentMethodId: string | null
  code: string | null
  name: string
  amount: number
  sharePercent: number
  count: number
}

export interface ProductRankRow {
  productId: string | null
  name: string
  categoryId: string | null
  categoryName: string
  quantity: number
  amount: number
  sharePercent: number
  isOthers: boolean
}

export interface KitchenMetric {
  available: boolean
  minutes: number | null
  sampleQuantity: number
  reason: string | null
}

export interface KitchenSla {
  available: boolean
  quantity: number | null
  percent: number | null
  sampleQuantity: number
  reason: string | null
}

export interface KitchenAreaRow {
  id: string | null
  name: string
  prepMinutes: number | null
  handoffMinutes: number | null
  sampleQuantity: number
}

export interface KitchenCaseRow {
  id: string
  orderId: string
  orderNumber: string
  tableId: string | null
  tableName: string
  productName: string
  areaId: string | null
  areaName: string
  quantity: number
  prepMinutes: number | null
  handoffMinutes: number | null
  serviceMode: string | null
  status: string
  overTarget: boolean
  targetMinutes: number | null
  coordinationNote: string | null
}

export interface StockAlertRow {
  id: string
  name: string
  category: string
  stock: number
  minStock: number
  unit: string
  level: 'out' | 'below' | 'at' | 'above'
  levelLabel: string
}

export interface WasteReasonShare {
  wasteReasonId: string | null
  name: string
  count: number
  amount: number
}

export interface ReportOverview {
  generatedAt: string
  period: ReportPeriodInfo
  restaurant: {
    currency: string
    currencySymbol: string
    taxIncluded: boolean
    taxPercent: number
  }
  recognition: {
    event: string
    amountBasis: string
    ticketBasis: string
    collectedBasis: string
    receivedBasis: string
  }
  kpis: {
    sales: MoneyKpi
    collected: MoneyKpi
    balance: MoneyKpi
    ticket: MoneyKpi
  }
  series: SeriesPoint[]
  payments: {
    scope: PaymentScope
    scopeLabel: string
    total: number
    methods: PaymentMethodShare[]
  }
  products: {
    items: ProductRankRow[]
    totalAmount: number
    totalQuantity: number
    categories: { id: string; name: string }[]
  }
  kitchen: {
    prep: KitchenMetric
    handoff: KitchenMetric
    overTarget: KitchenSla
    areas: KitchenAreaRow[]
    areaOptions: { id: string; name: string }[]
  }
  stock: {
    current: boolean
    notice: string
    items: StockAlertRow[]
    outCount: number
    belowCount: number
  }
  wastes: {
    available: boolean
    amount: number
    count: number
    notice: string
    byReason: WasteReasonShare[]
    topIngredients: { ingredientId: string | null; name: string; amount: number; quantity: number }[]
    stockCount: number
    preparationCount: number
    percentOfSales: number | null
  }
}

export interface ReportPage<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  totalAmount: number
}

export interface SaleRow {
  id: string
  saleNumber: string
  accountId: string
  accountName: string
  sessionId: string | null
  tableId: string | null
  tableName: string
  status: string
  statusLabel: string
  recognizedAt: string
  subtotal: number
  taxAmount: number
  discountAmount: number
  total: number
  collected: number
  balance: number
}

export interface PaymentRow {
  id: string
  createdAt: string | null
  paymentMethodId: string | null
  methodName: string
  amount: number
  receivedAmount: number
  changeAmount: number
  saleId: string | null
  saleNumber: string | null
  accountId: string
  accountName: string
  tableId: string | null
  reference: string | null
  userName: string | null
}

export interface WasteRow {
  id: string
  code: string
  createdAt: string | null
  origin: string
  originLabel: string
  affectsStock: boolean
  ingredientId: string | null
  ingredientName: string
  quantity: number
  unit: string
  reasonName: string
  totalCost: number
  userId: string | null
  userName: string | null
  orderItemId: string | null
}

export const REPORT_PRESETS: { value: ReportPreset; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'last_7_days', label: 'Últimos 7 días' },
  { value: 'this_month', label: 'Este mes' },
  { value: 'custom', label: 'Rango personalizado' },
]

export const EMPTY_OVERVIEW: ReportOverview = {
  generatedAt: new Date(0).toISOString(),
  period: {
    preset: 'today',
    timezone: 'America/Lima',
    from: '',
    to: '',
    previousFrom: '',
    previousTo: '',
    label: '',
    previousLabel: '',
    incomplete: false,
    incompleteReason: null,
    grain: 'hour',
    compare: false,
  },
  restaurant: { currency: 'PEN', currencySymbol: 'S/', taxIncluded: true, taxPercent: 18 },
  recognition: {
    event: '',
    amountBasis: '',
    ticketBasis: '',
    collectedBasis: '',
    receivedBasis: '',
  },
  kpis: {
    sales: { label: 'Ventas del período', description: '', value: 0, previousValue: null, changePercent: null, changeLabel: null },
    collected: { label: 'Cobrado de esas ventas', description: '', value: 0, previousValue: null, changePercent: null, changeLabel: null },
    balance: { label: 'Saldo de esas ventas', description: '', value: 0, previousValue: null, changePercent: null, changeLabel: null },
    ticket: { label: 'Ticket por atención', description: '', value: 0, previousValue: null, changePercent: null, changeLabel: null, available: false, reason: 'Sin datos de ventas en modo local.' },
  },
  series: [],
  payments: { scope: 'selected_sales', scopeLabel: 'Cobros de las ventas seleccionadas', total: 0, methods: [] },
  products: { items: [], totalAmount: 0, totalQuantity: 0, categories: [] },
  kitchen: {
    prep: { available: false, minutes: null, sampleQuantity: 0, reason: 'Sin marcas de tiempo de preparación en modo local.' },
    handoff: { available: false, minutes: null, sampleQuantity: 0, reason: 'Sin marcas de tiempo de entrega en modo local.' },
    overTarget: { available: false, quantity: null, percent: null, sampleQuantity: 0, reason: 'Sin objetivo de preparación en modo local.' },
    areas: [],
    areaOptions: [],
  },
  stock: { current: true, notice: 'Este bloque muestra el stock actual.', items: [], outCount: 0, belowCount: 0 },
  wastes: { available: true, amount: 0, count: 0, notice: '', byReason: [], topIngredients: [], stockCount: 0, preparationCount: 0, percentOfSales: null },
}
