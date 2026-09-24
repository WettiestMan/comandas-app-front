/**
 * Conceptual WebSocket event names for future real-time features.
 * Do not open a live connection until a backend is available.
 */
export const WEBSOCKET_EVENTS = {
  ORDER_CREATED: 'ORDER_CREATED',
  ORDER_UPDATED: 'ORDER_UPDATED',
  KITCHEN_ITEM_UPDATED: 'KITCHEN_ITEM_UPDATED',
  KITCHEN_READY_TO_SERVE: 'KITCHEN_READY_TO_SERVE',
  TABLE_UPDATED: 'TABLE_UPDATED',
  STOCK_UPDATED: 'STOCK_UPDATED',
} as const

export type WebsocketEventName =
  (typeof WEBSOCKET_EVENTS)[keyof typeof WEBSOCKET_EVENTS]

export interface WebsocketEventPayloadMap {
  ORDER_CREATED: { orderId: string }
  ORDER_UPDATED: { orderId: string }
  KITCHEN_ITEM_UPDATED: { orderItemId: string }
  KITCHEN_READY_TO_SERVE: { tableName: string; course: string; count: number }
  TABLE_UPDATED: { tableId: string }
  STOCK_UPDATED: { productId: string }
}
