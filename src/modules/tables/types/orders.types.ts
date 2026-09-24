export const ORDER_LIFECYCLE_STATUSES = ['DRAFT', 'SENT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const

export type OrderLifecycleStatus = (typeof ORDER_LIFECYCLE_STATUSES)[number]

export const ORDER_ITEM_STATUSES = [
  'DRAFT',
  'PENDING',
  'IN_PREPARATION',
  'READY',
  'WAITING_COORDINATION',
  'READY_TO_SERVE',
  'SERVED',
  'CANCELLED',
  'REJECTED',
] as const

export type OrderItemStatus = (typeof ORDER_ITEM_STATUSES)[number]

export interface OrderItemModifier {
  groupId: string
  groupName: string
  optionId: string
  optionName: string
  priceDelta: number
}

export interface OrderItem {
  id: string
  orderId: string
  accountId: string
  productId: string
  productName: string
  productImageUrl: string | null
  kitchenAreaId: string
  kitchenAreaName: string
  kitchenAreaColor: string
  unitPrice: number
  quantity: number
  lineTotal: number
  modifiers: OrderItemModifier[]
  removedIngredients: string[]
  allergenIds: string[]
  allergenWarning: boolean
  allergenAcknowledged: boolean
  notes: string
  status: OrderItemStatus
  sentAt: string | null
  startedAt: string | null
  readyAt: string | null
  servedAt: string | null
  cancelledAt: string | null
  cancellationReasonId: string | null
  cancellationReasonName: string | null
  cancellationNote: string | null
  startedQty: number
  preparedQty: number
  releasedQty: number
  servedQty: number
  toPrepareQty: number
  toReleaseQty: number
  toServeQty: number
  serviceMode: 'AS_READY' | 'COORDINATED' | null
  serviceCourse: string | null
}

export type OrderServiceMode = 'AS_READY' | 'COORDINATED'

export interface Order {
  id: string
  number: number
  sessionId: string
  tableId: string
  status: OrderLifecycleStatus
  notes: string
  /** Null while the draft still inherits the table session default. */
  serviceMode: OrderServiceMode | null
  createdAt: string
  sentAt: string | null
  items: OrderItem[]
}

export interface AddOrderItemPayload {
  orderId: string
  accountId: string
  productId: string
  quantity: number
  modifiers: OrderItemModifier[]
  removedIngredients: string[]
  allergenIds: string[]
  allergenAcknowledged?: boolean
  notes?: string
}

export interface UpdateOrderItemPayload {
  quantity?: number
  modifiers?: OrderItemModifier[]
  removedIngredients?: string[]
  allergenIds?: string[]
  allergenAcknowledged?: boolean
  notes?: string
  accountId?: string
}

export interface CancelOrderItemPayload {
  itemId: string
  reasonId: string
  note?: string
}

export interface UpdateDraftPayload {
  serviceMode: OrderServiceMode
}

export interface SendOrderPayload {
  serviceMode?: OrderServiceMode
}
