import type { KitchenHistoryDuration, KitchenHistoryEvent, KitchenItem, KitchenItemHistory } from '@/modules/kitchen/types/kitchen.types'

function diff(from: string | null, to: string | null): number {
  if (!from || !to) return 0
  const start = new Date(from).getTime()
  const end = new Date(to).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return 0
  return Math.max(0, end - start)
}

export function buildItemHistory(item: KitchenItem, nowIso = new Date().toISOString()): KitchenItemHistory {
  const events: KitchenHistoryEvent[] = [
    { key: 'sent', label: 'Pedido recibido', at: item.sentAt },
    { key: 'started', label: 'Preparación iniciada', at: item.preparationStartedAt },
    { key: 'ready', label: 'Listo', at: item.readyAt },
    { key: 'readyToServe', label: 'Listo para servir', at: item.readyToServeAt },
    { key: 'served', label: 'Servido', at: item.servedAt },
    { key: 'cancelled', label: 'Cancelado', at: item.cancelledAt },
    { key: 'rejected', label: 'Rechazado', at: item.rejectedAt },
  ]

  const endPrep = item.readyAt ?? nowIso
  const endCoord = item.readyToServeAt ?? nowIso
  const endServe = item.servedAt ?? nowIso

  const durations: KitchenHistoryDuration[] = [
    { key: 'waitKitchen', label: 'Espera cocina', ms: diff(item.sentAt, item.preparationStartedAt ?? nowIso) },
    { key: 'prep', label: 'Preparación', ms: item.preparationStartedAt ? diff(item.preparationStartedAt, endPrep) : 0 },
    { key: 'coord', label: 'Coordinación', ms: item.readyAt ? diff(item.readyAt, endCoord) : 0 },
    { key: 'waitWaiter', label: 'Espera mesero', ms: item.readyToServeAt ? diff(item.readyToServeAt, endServe) : 0 },
    { key: 'total', label: 'Tiempo total', ms: diff(item.sentAt, item.servedAt ?? item.cancelledAt ?? item.rejectedAt ?? nowIso) },
  ]

  return { item, events, durations }
}
