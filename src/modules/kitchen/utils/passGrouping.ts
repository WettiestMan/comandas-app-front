import type { KitchenItem, PassOrder, PassTable } from '@/modules/kitchen/types/kitchen.types'

export function tableCodeOf(name: string): string {
  return name.replace(/^Mesa\s+/i, '').trim() || name
}

export function summarizePassOrder(items: KitchenItem[]): PassOrder {
  const sample = items[0]
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0)
  const preparedQty = items.reduce((sum, item) => sum + item.preparedQty, 0)
  const servedQty = items.reduce((sum, item) => sum + item.servedQty, 0)
  const toPrepareQty = items.reduce((sum, item) => sum + item.toPrepareQty, 0)
  const toReleaseQty = items.reduce((sum, item) => sum + item.toReleaseQty, 0)
  const toServeQty = items.reduce((sum, item) => sum + item.toServeQty, 0)
  const mode = sample?.serviceMode ?? 'COORDINATED'
  const completed = quantity > 0 && servedQty >= quantity
  const canConfirmJoint = mode === 'COORDINATED' && !completed && toPrepareQty === 0 && toReleaseQty + toServeQty > 0
  let blockReason: string | null = null
  if (mode === 'COORDINATED' && !completed && !canConfirmJoint) {
    blockReason = quantity < 1 ? 'La comanda no tiene unidades vigentes.' : 'Falta preparación para entregar juntas.'
  }
  if (mode === 'AS_READY' && !completed && toServeQty < 1) {
    blockReason = 'Sin unidades listas para entregar.'
  }

  let statusLabel = 'En preparación'
  if (completed) statusLabel = 'Comanda completada'
  else if (mode === 'COORDINATED') statusLabel = canConfirmJoint ? 'Lista para entregar' : 'En preparación'
  else if (servedQty > 0) statusLabel = 'Entrega parcial'
  else if (toServeQty > 0) statusLabel = 'Lista para entregar'

  return {
    key: `${sample?.tableSessionId ?? ''}:${sample?.orderId ?? ''}`,
    orderId: sample?.orderId ?? '',
    orderNumber: sample?.orderNumber ?? '',
    tableId: sample?.tableId ?? '',
    tableName: sample?.tableName ?? 'Mesa',
    tableSessionId: sample?.tableSessionId ?? '',
    accountId: sample?.accountId ?? '',
    accountLabel: sample?.accountLabel ?? 'Cuenta General',
    waiterName: sample?.waiterName ?? '',
    serviceMode: mode,
    sentAt: items.map((item) => item.sentAt).filter(Boolean).sort()[0] ?? sample?.sentAt ?? null,
    items,
    quantity,
    preparedQty,
    servedQty,
    toPrepareQty,
    toReleaseQty,
    toServeQty,
    completed,
    canConfirmJoint,
    jointQuantity: toReleaseQty + toServeQty,
    blockReason,
    statusLabel,
  }
}

export function buildPassTables(items: KitchenItem[], scope: 'active' | 'completed'): PassTable[] {
  const byOrder = new Map<string, KitchenItem[]>()
  for (const item of items) {
    if (item.status === 'CANCELLED' || item.status === 'REJECTED') continue
    const current = byOrder.get(item.orderId) ?? []
    current.push(item)
    byOrder.set(item.orderId, current)
  }

  const tables = new Map<string, PassTable>()
  for (const orderItems of byOrder.values()) {
    const order = summarizePassOrder(orderItems)
    if (scope === 'active' && order.completed) continue
    if (scope === 'completed' && !order.completed) continue
    const current = tables.get(order.tableId) ?? {
      tableId: order.tableId,
      tableName: order.tableName,
      tableCode: tableCodeOf(order.tableName),
      tableSessionId: order.tableSessionId,
      waiterName: order.waiterName,
      activeOrderCount: 0,
      orders: [],
    }
    current.orders.push(order)
    current.activeOrderCount = current.orders.length
    tables.set(order.tableId, current)
  }

  return [...tables.values()].map((table) => ({
    ...table,
    orders: table.orders.slice().sort((left, right) => (left.sentAt ?? '').localeCompare(right.sentAt ?? '')),
    activeOrderCount: table.orders.length,
  }))
}

export type PassItemDeliveryAction = 'serve' | 'waiting' | 'done'

export function passItemDeliveryAction(
  item: Pick<KitchenItem, 'quantity' | 'servedQty' | 'toServeQty'>,
): PassItemDeliveryAction {
  if (item.quantity > 0 && item.servedQty >= item.quantity) return 'done'
  if (item.toServeQty > 0) return 'serve'
  return 'waiting'
}

export function passItemLines(item: KitchenItem, order: PassOrder): { text: string; tone: 'wait' | 'prep' | 'ready' | 'done' }[] {
  const lines: { text: string; tone: 'wait' | 'prep' | 'ready' | 'done' }[] = []
  if (item.pendingQty > 0) {
    lines.push({ text: `${item.pendingQty} pendiente${item.pendingQty === 1 ? '' : 's'}`, tone: 'wait' })
  }
  if (item.preparingQty > 0) {
    lines.push({ text: `${item.preparingQty} en preparación`, tone: 'prep' })
  }
  const waiting = Math.max(0, item.availableQty - item.toServeQty)
  if (order.serviceMode === 'COORDINATED' && waiting > 0) {
    lines.push({
      text: order.canConfirmJoint
        ? `${waiting} preparada${waiting === 1 ? '' : 's'} · Grupo completo`
        : `${waiting} preparada${waiting === 1 ? '' : 's'} · Esperando al resto de la comanda`,
      tone: 'ready',
    })
  }
  if (item.toServeQty > 0) {
    lines.push({
      text:
        order.serviceMode === 'AS_READY'
          ? `${item.toServeQty} lista${item.toServeQty === 1 ? '' : 's'} para entregar`
          : `${item.toServeQty} preparada${item.toServeQty === 1 ? '' : 's'} · Grupo completo`,
      tone: 'ready',
    })
  }
  if (item.servedQty > 0) {
    lines.push({ text: `${item.servedQty} entregada${item.servedQty === 1 ? '' : 's'}`, tone: 'done' })
  }
  return lines
}

export function passProgressLabel(order: PassOrder): string {
  if (order.completed) return `Comanda completada · ${order.servedQty}/${order.quantity} entregadas`
  if (order.serviceMode === 'COORDINATED') {
    return order.canConfirmJoint
      ? `Lista para entregar · ${order.preparedQty}/${order.quantity} preparadas`
      : `En preparación · ${order.preparedQty}/${order.quantity} preparadas`
  }
  return `${order.statusLabel} · ${order.servedQty}/${order.quantity} entregadas`
}
