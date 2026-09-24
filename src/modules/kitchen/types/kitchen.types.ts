export type KitchenItemStatus =
  | 'PENDING'
  | 'IN_PREPARATION'
  | 'READY'
  | 'WAITING_COORDINATION'
  | 'READY_TO_SERVE'
  | 'SERVED'
  | 'CANCELLED'
  | 'REJECTED'

export type ServiceCourse = 'STARTER' | 'MAIN' | 'DESSERT' | 'DRINK' | 'OTHER'

export type ServiceMode = 'AS_READY' | 'COORDINATED'

export type SemaphoreTone = 'NORMAL' | 'WARNING' | 'DELAYED'

export type KitchenBoardColumn = 'PENDING' | 'IN_PREPARATION' | 'READY'

export interface KitchenProductRef {
  id: string
  name: string
}

export interface KitchenAreaRef {
  id: string
  name: string
  slug: string
  color: string
}

export interface KitchenItem {
  id: string
  orderId: string
  orderNumber: string
  tableId: string
  tableName: string
  tableSessionId: string
  accountId: string
  accountLabel: string
  waiterName: string
  dinerCount: number
  product: KitchenProductRef
  quantity: number
  startedQty: number
  preparedQty: number
  releasedQty: number
  servedQty: number
  pendingQty: number
  preparingQty: number
  availableQty: number
  toPrepareQty: number
  toReleaseQty: number
  toServeQty: number
  kitchenVersion: number
  batchId: string
  batchLabel: string
  kitchenArea: KitchenAreaRef
  serviceCourse: ServiceCourse
  serviceMode: ServiceMode
  status: KitchenItemStatus
  statusLabel: string
  preparationTimeMinutes: number
  warningPercent: number
  delayPercent: number
  sentAt: string
  preparationStartedAt: string | null
  readyAt: string | null
  readyToServeAt: string | null
  servedAt: string | null
  cancelledAt: string | null
  rejectedAt: string | null
  modifiers: string[]
  allergens: string[]
  removedIngredients: string[]
  notes: string | null
  cancellationReasonName: string | null
  rejectionReasonName: string | null
  servedByName: string | null
}

export interface KitchenMetrics {
  pending: number
  preparing: number
  ready: number
  delayed: number
}

export interface KitchenBoard {
  items: KitchenItem[]
  areas: KitchenAreaRef[]
  metrics: KitchenMetrics
  shiftLabel: string
}

export interface CoordinationGroup {
  key: string
  tableSessionId: string
  orderId: string
  orderNumber: string
  accountId: string
  tableName: string
  accountLabel: string
  waiterName: string
  serviceCourse: ServiceCourse
  serviceMode: ServiceMode
  items: KitchenItem[]
  readyCount: number
  total: number
  releasedQty: number
  complete: boolean
  canRelease: boolean
  statusLabel: string
}

export interface DispatchGroup {
  key: string
  tableId: string
  tableSessionId: string
  orderId: string
  orderNumber: string
  tableName: string
  accountLabel: string
  waiterName: string
  serviceCourse: ServiceCourse
  items: KitchenItem[]
  readyToServeAt: string
  toServeQty: number
}

export interface PassOrder {
  key: string
  orderId: string
  orderNumber: string
  tableId: string
  tableName: string
  tableSessionId: string
  accountId: string
  accountLabel: string
  waiterName: string
  serviceMode: ServiceMode
  sentAt: string | null
  items: KitchenItem[]
  quantity: number
  preparedQty: number
  servedQty: number
  toPrepareQty: number
  toReleaseQty: number
  toServeQty: number
  completed: boolean
  canConfirmJoint: boolean
  jointQuantity: number
  blockReason: string | null
  statusLabel: string
}

export interface PassTable {
  tableId: string
  tableName: string
  tableCode: string
  tableSessionId: string
  waiterName: string
  activeOrderCount: number
  orders: PassOrder[]
}

export interface KitchenPassBoard {
  tables: PassTable[]
  completed: PassTable[]
  toCoordinate: CoordinationGroup[]
  readyToServe: DispatchGroup[]
  served: {
    data: KitchenItem[]
    meta: { page: number; perPage: number; total: number }
  }
}

export interface KitchenEvent {
  id: number
  type: string
  tableId: string | null
  tableSessionId: string | null
  orderItemId: string | null
  payload: Record<string, unknown>
  createdAt: string | null
}

export interface KitchenHistoryEvent {
  key: string
  label: string
  at: string | null
}

export interface KitchenHistoryDuration {
  key: string
  label: string
  ms: number
}

export interface KitchenItemHistory {
  item: KitchenItem
  events: KitchenHistoryEvent[]
  durations: KitchenHistoryDuration[]
}

export interface KitchenReasonPayload {
  reasonId: string
  reasonName?: string
  note?: string
}

export interface KitchenToast {
  id: string
  tableName: string
  courseLabel: string
  count: number
  createdAt: number
  href?: string
}

export interface KitchenDto {
  id: string
  order_id: string
  order_number: string
  table_id: string
  table_name: string
  table_session_id: string
  account_id: string
  account_label: string
  waiter_name: string
  diner_count: number
  product: { id: string; name: string }
  quantity: number
  started_qty: number
  prepared_qty: number
  released_qty: number
  served_qty: number
  pending_qty: number
  preparing_qty: number
  available_qty: number
  to_prepare_qty: number
  to_release_qty: number
  to_serve_qty: number
  kitchen_version: number
  batch_id: string
  batch_label: string
  kitchen_area: { id: string; name: string; slug: string; color: string }
  service_course: ServiceCourse
  service_mode: ServiceMode
  status: KitchenItemStatus
  status_label: string
  preparation_time_minutes: number
  warning_percent: number
  delay_percent: number
  sent_at: string
  preparation_started_at: string | null
  ready_at: string | null
  ready_to_serve_at: string | null
  served_at: string | null
  cancelled_at: string | null
  rejected_at: string | null
  modifiers: string[]
  allergens: string[]
  removed_ingredients: string[]
  notes: string | null
  cancellation_reason_name: string | null
  rejection_reason_name: string | null
}
