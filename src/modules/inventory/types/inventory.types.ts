export type StockLevel = 'out' | 'below' | 'at' | 'above'

export type InventoryView = 'stock' | 'kardex' | 'wastes'

export type WasteOrigin = 'STOCK' | 'PREPARATION'

export interface StockRow {
  id: string
  code: string
  name: string
  category: string
  unit: string
  stockRegistered: number
  minStock: number
  averageCost: number
  level: StockLevel
  levelLabel: string
}

export interface KardexRow {
  id: string
  occurredAt: string | null
  ingredientId: string
  ingredientCode: string
  ingredientName: string
  type: string
  reason: string
  reasonLabel: string
  quantity: number
  unit: string
  stockBefore: number
  stockAfter: number
  unitCost: number
  totalCost: number
  userId: string | null
  userName: string | null
  document: string
  notes: string | null
  reversedMovementId: string | null
  isReversed: boolean
}

export interface WasteRow {
  id: string
  code: string | null
  occurredAt: string | null
  ingredientId: string
  ingredientName: string
  quantity: number
  unit: string
  origin: WasteOrigin
  affectsStock: boolean
  effectLabel: string
  reason: string
  userId: string | null
  userName: string | null
  unitCost: number
  totalCost: number
  stockBefore: number | null
  stockAfter: number | null
  notes: string | null
  sourceMovementId: string | null
  orderItemId: string | null
  orderNumber: string | null
}

export interface InventoryPage<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface KardexPage extends InventoryPage<KardexRow> {
  openingBalance: { quantity: number; asOf: string; ingredientId: string | null } | null
}

export type ReceiptOrigin = 'PURCHASE' | 'REPLENISHMENT'

export interface InventoryMeta {
  categories: string[]
  reasons: { value: string; label: string }[]
  wasteReasons: { id: string; code: string; name: string; requiresNote: boolean }[]
  adjustmentReasons: { id: string; code: string; name: string }[]
  suppliers: { id: string; name: string }[]
  receiptOrigins: { value: ReceiptOrigin; label: string }[]
  tracksLots: boolean
  supportsAttachments: boolean
  businessDate: string
  ingredients: { id: string; code: string; name: string; unit: string; stockCurrent: number; averageCost: number }[]
  consumptionSources: ConsumptionSource[]
  allowNegativeStock: boolean
}

export interface ConsumptionSource {
  id: string
  ingredientId: string
  ingredientName: string
  unit: string
  quantity: number
  remainingQty: number
  unitCost: number
  orderItemId: string | null
  orderNumber: string | null
  productName: string | null
  occurredAt: string | null
}

export interface StockFilters {
  search: string
  category: string
  level: string
  page: number
}

export interface KardexFilters {
  search: string
  ingredientId: string
  reason: string
  from: string
  to: string
  page: number
}

export interface WasteFilters {
  search: string
  origin: string
  page: number
}

export interface RegisterWastePayload {
  origin: WasteOrigin
  ingredientId?: string
  sourceMovementId?: string
  quantity: number
  wasteReasonId: string
  notes?: string
  idempotencyKey: string
}

export interface ReverseMovementPayload {
  notes: string
  idempotencyKey: string
}

export interface RegisterReceiptPayload {
  occurredOn: string
  ingredientId: string
  origin: ReceiptOrigin
  supplierId: string
  documentReference: string
  quantity: number
  unitCost: number
  notes?: string
  idempotencyKey: string
}

export interface RegisterAdjustmentPayload {
  occurredOn: string
  ingredientId: string
  expectedStock: number
  countedQuantity: number
  adjustmentReasonId: string
  documentReference: string
  justification: string
  idempotencyKey: string
}
