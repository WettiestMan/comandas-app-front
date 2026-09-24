import { AppOperationError, SettingsValidationError } from '@/utils/errorHandler'
import type {
  KitchenBoard,
  KitchenItem,
  KitchenItemHistory,
  KitchenPassBoard,
  KitchenReasonPayload,
  ServiceCourse,
  ServiceMode,
} from '@/modules/kitchen/types/kitchen.types'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { buildCoordinationGroups, buildDispatchGroups, isGroupComplete, promoteGroup } from '@/modules/kitchen/utils/coordination'
import { countKitchenUnits, deriveKitchenQuantities } from '@/modules/kitchen/utils/kitchenQuantities'
import { buildPassTables } from '@/modules/kitchen/utils/passGrouping'
import { countMetrics } from '@/modules/kitchen/utils/kitchenStatus'
import { buildItemHistory } from '@/modules/kitchen/utils/kitchenHistory'

const DELAY_MS = 40

function wait(ms = DELAY_MS): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function isoMinutesAgo(minutes: number, extraSeconds = 0): string {
  return new Date(Date.now() - minutes * 60_000 - extraSeconds * 1000).toISOString()
}

function isoNow(): string {
  return new Date().toISOString()
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

const AREAS = {
  hot: { id: 'area-hot', name: 'Cocina Caliente', slug: 'cocina-caliente', color: 'red' },
  cold: { id: 'area-cold', name: 'Cocina Fría', slug: 'cocina-fria', color: 'blue' },
  bar: { id: 'area-bar', name: 'Barra', slug: 'barra', color: 'green' },
} as const

function baseItem(partial: Partial<KitchenItem> & Pick<KitchenItem, 'id' | 'product' | 'kitchenArea' | 'serviceCourse' | 'status'>): KitchenItem {
  const quantity = partial.quantity ?? 1
  const status = partial.status
  const preparedQty =
    partial.preparedQty ??
    (['READY', 'WAITING_COORDINATION', 'READY_TO_SERVE', 'SERVED'].includes(status) ? quantity : 0)
  const releasedQty =
    partial.releasedQty ?? (status === 'READY_TO_SERVE' || status === 'SERVED' ? quantity : 0)
  const servedQty = partial.servedQty ?? (status === 'SERVED' ? quantity : 0)
  const startedQty =
    partial.startedQty ??
    (partial.preparationStartedAt || ['IN_PREPARATION', 'READY', 'WAITING_COORDINATION', 'READY_TO_SERVE', 'SERVED'].includes(status)
      ? quantity
      : 0)
  const quantities = deriveKitchenQuantities({
    quantity,
    startedQty,
    preparedQty,
    releasedQty,
    servedQty,
    preparationStartedAt: partial.preparationStartedAt ?? null,
  })
  return {
    orderId: 'ord-1025',
    orderNumber: '1025',
    tableId: 'tbl-12',
    tableName: 'M-12',
    tableSessionId: 'ses-12',
    accountId: 'acc-12',
    accountLabel: 'Cuenta General',
    waiterName: 'Juan Pérez',
    dinerCount: 4,
    kitchenVersion: 0,
    batchId: partial.orderId ?? 'ord-1025',
    batchLabel: `Tanda #${partial.orderNumber ?? '1025'}`,
    serviceMode: 'COORDINATED',
    statusLabel: status,
    preparationTimeMinutes: 15,
    warningPercent: 70,
    delayPercent: 100,
    sentAt: isoMinutesAgo(18),
    preparationStartedAt: null,
    readyAt: null,
    readyToServeAt: null,
    servedAt: null,
    cancelledAt: null,
    rejectedAt: null,
    modifiers: [],
    allergens: [],
    removedIngredients: [],
    notes: null,
    cancellationReasonName: null,
    rejectionReasonName: null,
    servedByName: null,
    ...partial,
    quantity,
    preparedQty,
    releasedQty,
    servedQty,
    ...quantities,
  }
}

function seedItems(): KitchenItem[] {
  return [
    baseItem({
      id: 'kit-ceviche',
      product: { id: 'dish-ceviche', name: 'Ceviche' },
      kitchenArea: AREAS.cold,
      serviceCourse: 'STARTER',
      status: 'READY',
      preparationTimeMinutes: 10,
      sentAt: isoMinutesAgo(18),
      preparationStartedAt: isoMinutesAgo(16),
      readyAt: isoMinutesAgo(8),
      allergens: ['Mariscos'],
      removedIngredients: ['Cebolla', 'Picante'],
      notes: '⚠ ALERGIA: MARISCOS',
    }),
    baseItem({
      id: 'kit-lomo-1025',
      product: { id: 'dish-1', name: 'Lomo Saltado' },
      kitchenArea: AREAS.hot,
      serviceCourse: 'MAIN',
      status: 'WAITING_COORDINATION',
      preparationTimeMinutes: 15,
      sentAt: isoMinutesAgo(18),
      preparationStartedAt: isoMinutesAgo(16),
      readyAt: isoMinutesAgo(4, 32),
      modifiers: ['Término 3/4'],
      removedIngredients: ['Cebolla'],
      allergens: ['Soya'],
    }),
    baseItem({
      id: 'kit-arroz-1025',
      product: { id: 'dish-arroz', name: 'Arroz con Mariscos' },
      kitchenArea: AREAS.hot,
      serviceCourse: 'MAIN',
      status: 'IN_PREPARATION',
      preparationTimeMinutes: 15,
      sentAt: isoMinutesAgo(18),
      preparationStartedAt: isoMinutesAgo(13),
      allergens: ['Mariscos'],
    }),
    baseItem({
      id: 'kit-chicha',
      product: { id: 'dish-chicha', name: 'Chicha' },
      kitchenArea: AREAS.bar,
      serviceCourse: 'DRINK',
      status: 'READY_TO_SERVE',
      preparationTimeMinutes: 4,
      serviceMode: 'AS_READY',
      sentAt: isoMinutesAgo(18),
      preparationStartedAt: isoMinutesAgo(17),
      readyAt: isoMinutesAgo(14),
      readyToServeAt: isoMinutesAgo(14),
    }),
    baseItem({
      id: 'kit-causa-08',
      orderId: 'ord-1021',
      orderNumber: '1021',
      tableId: 'tbl-8',
      tableName: 'M-08',
      tableSessionId: 'ses-08',
      accountId: 'acc-08',
      waiterName: 'Ana López',
      dinerCount: 2,
      product: { id: 'dish-causa', name: 'Causa Limeña' },
      kitchenArea: AREAS.cold,
      serviceCourse: 'STARTER',
      serviceMode: 'AS_READY',
      status: 'READY_TO_SERVE',
      preparationTimeMinutes: 10,
      sentAt: isoMinutesAgo(12),
      preparationStartedAt: isoMinutesAgo(11),
      readyAt: isoMinutesAgo(6),
      readyToServeAt: isoMinutesAgo(6),
    }),
    baseItem({
      id: 'kit-lomo-08',
      orderId: 'ord-1021',
      orderNumber: '1021',
      tableId: 'tbl-8',
      tableName: 'M-08',
      tableSessionId: 'ses-08',
      accountId: 'acc-08',
      waiterName: 'Ana López',
      dinerCount: 2,
      product: { id: 'dish-1', name: 'Lomo Saltado' },
      kitchenArea: AREAS.hot,
      serviceCourse: 'MAIN',
      serviceMode: 'AS_READY',
      status: 'IN_PREPARATION',
      preparationTimeMinutes: 15,
      sentAt: isoMinutesAgo(12),
      preparationStartedAt: isoMinutesAgo(8),
      modifiers: ['Término 3/4'],
    }),
    baseItem({
      id: 'kit-anticucho-08',
      orderId: 'ord-1021',
      orderNumber: '1021',
      tableId: 'tbl-8',
      tableName: 'M-08',
      tableSessionId: 'ses-08',
      accountId: 'acc-08',
      waiterName: 'Ana López',
      dinerCount: 2,
      product: { id: 'dish-anticuchos', name: 'Anticuchos de Corazón' },
      kitchenArea: AREAS.hot,
      serviceCourse: 'MAIN',
      serviceMode: 'AS_READY',
      status: 'SERVED',
      preparationTimeMinutes: 12,
      sentAt: isoMinutesAgo(12),
      preparationStartedAt: isoMinutesAgo(11),
      readyAt: isoMinutesAgo(7),
      readyToServeAt: isoMinutesAgo(7),
      servedAt: isoMinutesAgo(5),
      servedByName: 'Ana López',
    }),
    baseItem({
      id: 'kit-pending',
      orderId: 'ord-1030',
      orderNumber: '1030',
      tableId: 'tbl-4',
      tableName: 'M-04',
      tableSessionId: 'ses-04',
      accountId: 'acc-04',
      waiterName: 'Carlos Mesero',
      dinerCount: 3,
      product: { id: 'dish-ceviche', name: 'Ceviche Mixto' },
      kitchenArea: AREAS.cold,
      serviceCourse: 'STARTER',
      serviceMode: 'COORDINATED',
      status: 'PENDING',
      preparationTimeMinutes: 10,
      sentAt: isoMinutesAgo(3, 42),
      allergens: ['Mariscos', 'Pescado'],
      notes: 'Sin cebolla. Alergia crítica a mariscos.',
    }),
    baseItem({
      id: 'kit-delayed',
      orderId: 'ord-1018',
      orderNumber: '1018',
      tableId: 'tbl-6',
      tableName: 'M-06',
      tableSessionId: 'ses-06',
      accountId: 'acc-06',
      waiterName: 'Juan Pérez',
      dinerCount: 2,
      product: { id: 'dish-lomo-ajo', name: 'Lomo al Ajillo' },
      kitchenArea: AREAS.hot,
      serviceCourse: 'MAIN',
      serviceMode: 'AS_READY',
      status: 'IN_PREPARATION',
      preparationTimeMinutes: 12,
      sentAt: isoMinutesAgo(28),
      preparationStartedAt: isoMinutesAgo(22),
    }),
    baseItem({
      id: 'kit-complete-a',
      orderId: 'ord-1011',
      orderNumber: '1011',
      tableId: 'tbl-3',
      tableName: 'M-03',
      tableSessionId: 'ses-03',
      accountId: 'acc-03',
      waiterName: 'Ana López',
      dinerCount: 2,
      product: { id: 'dish-causa', name: 'Causa' },
      kitchenArea: AREAS.cold,
      serviceCourse: 'STARTER',
      status: 'READY_TO_SERVE',
      preparationTimeMinutes: 10,
      sentAt: isoMinutesAgo(20),
      preparationStartedAt: isoMinutesAgo(19),
      readyAt: isoMinutesAgo(12),
      readyToServeAt: isoMinutesAgo(9),
    }),
    baseItem({
      id: 'kit-complete-b',
      orderId: 'ord-1011',
      orderNumber: '1011',
      tableId: 'tbl-3',
      tableName: 'M-03',
      tableSessionId: 'ses-03',
      accountId: 'acc-03',
      waiterName: 'Ana López',
      dinerCount: 2,
      product: { id: 'dish-ceviche', name: 'Ceviche' },
      kitchenArea: AREAS.cold,
      serviceCourse: 'STARTER',
      status: 'READY_TO_SERVE',
      preparationTimeMinutes: 10,
      sentAt: isoMinutesAgo(20),
      preparationStartedAt: isoMinutesAgo(19),
      readyAt: isoMinutesAgo(11),
      readyToServeAt: isoMinutesAgo(9),
      allergens: ['Mariscos'],
    }),
    baseItem({
      id: 'kit-cancelled',
      orderId: 'ord-1008',
      orderNumber: '1008',
      tableId: 'tbl-2',
      tableName: 'M-02',
      tableSessionId: 'ses-02',
      accountId: 'acc-02',
      waiterName: 'Carlos Mesero',
      dinerCount: 2,
      product: { id: 'dish-chicha', name: 'Chicha Morada' },
      kitchenArea: AREAS.bar,
      serviceCourse: 'DRINK',
      serviceMode: 'AS_READY',
      status: 'CANCELLED',
      preparationTimeMinutes: 4,
      sentAt: isoMinutesAgo(25),
      cancelledAt: isoMinutesAgo(24),
      cancellationReasonName: 'El comensal cambió de opinión / pedido',
    }),
    baseItem({
      id: 'kit-rejected',
      orderId: 'ord-1005',
      orderNumber: '1005',
      tableId: 'tbl-1',
      tableName: 'M-01',
      tableSessionId: 'ses-01',
      accountId: 'acc-01',
      waiterName: 'Juan Pérez',
      dinerCount: 2,
      product: { id: 'dish-pescado', name: 'Pescado a la Chorrillana' },
      kitchenArea: AREAS.hot,
      serviceCourse: 'MAIN',
      serviceMode: 'AS_READY',
      status: 'REJECTED',
      preparationTimeMinutes: 18,
      sentAt: isoMinutesAgo(30),
      rejectedAt: isoMinutesAgo(29),
      rejectionReasonName: 'Insumo o plato agotado en cocina',
      notes: 'No hay corvina para el servicio.',
    }),
  ]
}

interface KitchenDb {
  items: KitchenItem[]
  toasts: Array<{ id: string; tableName: string; courseLabel: string; count: number; createdAt: number }>
}

let db: KitchenDb = { items: seedItems(), toasts: [] }

export function resetKitchenMocks(): void {
  db = { items: seedItems(), toasts: [] }
}

function requireItem(id: string): KitchenItem {
  const item = db.items.find((row) => row.id === id)
  if (!item) {
    throw new AppOperationError('El ítem de cocina no existe.', 404)
  }
  return item
}

function board(areaId?: string): KitchenBoard {
  const visible = areaId && areaId !== 'all'
    ? db.items.filter((item) => item.kitchenArea.id === areaId || item.kitchenArea.slug === areaId)
    : db.items
  const active = visible.filter((item) => !['SERVED', 'CANCELLED', 'REJECTED'].includes(item.status))
  return {
    items: clone(active),
    areas: clone(Object.values(AREAS)),
    metrics: { ...countMetrics(active, Date.now()), ...countKitchenUnits(active) },
    shiftLabel: 'Turno de Almuerzo Activo',
  }
}

function pushReadyToast(items: KitchenItem[]): void {
  if (items.length === 0) return
  const sample = items[0]
  if (!sample) return
  db.toasts.unshift({
    id: `toast-${Date.now()}`,
    tableName: sample.tableName,
    courseLabel: COURSE_LABELS[sample.serviceCourse],
    count: items.length,
    createdAt: Date.now(),
  })
  db.toasts = db.toasts.slice(0, 6)
}

function applyReady(item: KitchenItem): KitchenItem {
  const now = isoNow()
  Object.assign(item, deriveKitchenQuantities(item))
  if (item.serviceMode === 'AS_READY' && item.preparedQty > item.releasedQty) {
    item.releasedQty = item.preparedQty
    item.readyToServeAt = item.readyToServeAt ?? now
    Object.assign(item, deriveKitchenQuantities(item))
    pushReadyToast([item])
  }

  if (item.preparingQty > 0 || item.pendingQty > 0) {
    item.status = 'IN_PREPARATION'
    item.statusLabel = 'En preparación'
    return item
  }

  if (item.serviceMode === 'AS_READY') {
    item.status = 'READY_TO_SERVE'
    item.statusLabel = 'Listo para entregar'
    return item
  }

  item.status = 'WAITING_COORDINATION'
  item.statusLabel = 'Preparación completa · Pendiente de liberar'

  const projected = db.items.map((row) => (row.id === item.id ? item : row))
  if (isGroupComplete(projected, item)) {
    db.items = promoteGroup(db.items, item, now)
    const group = db.items.filter(
      (row) =>
        row.tableSessionId === item.tableSessionId &&
        row.orderId === item.orderId &&
        row.serviceCourse === item.serviceCourse &&
        row.status === 'READY_TO_SERVE' &&
        row.readyToServeAt === now,
    )
    pushReadyToast(group)
    return requireItem(item.id)
  }

  item.status = 'WAITING_COORDINATION'
  return item
}

export const kitchenMockRepository = {
  async getKitchenBoard(areaId?: string): Promise<KitchenBoard> {
    await wait()
    return board(areaId)
  },

  async getKitchenAreaBoard(areaId: string): Promise<KitchenBoard> {
    return kitchenMockRepository.getKitchenBoard(areaId)
  },

  async getCoordinationBoard(course?: ServiceCourse | 'all') {
    await wait()
    const groups = buildCoordinationGroups(db.items)
    return groups.filter((group) => course && course !== 'all' ? group.serviceCourse === course : true)
  },

  async getDispatchBoard() {
    await wait()
    return buildDispatchGroups(db.items)
  },

  async getPassBoard(_page = 1): Promise<KitchenPassBoard> {
    await wait()
    return {
      tables: buildPassTables(db.items, 'active'),
      completed: buildPassTables(db.items, 'completed'),
      toCoordinate: buildCoordinationGroups(db.items),
      readyToServe: buildDispatchGroups(db.items),
      served: { data: db.items.filter((item) => item.servedQty > 0), meta: { page: 1, perPage: 20, total: 0 } },
    }
  },

  async startPreparation(id: string, quantity?: number): Promise<KitchenItem> {
    await wait()
    const item = requireItem(id)
    const available = item.pendingQty
    if (available < 1) {
      throw new AppOperationError('No hay unidades pendientes de iniciar.', 409)
    }
    const qty = quantity ?? available
    if (qty < 1 || qty > available) {
      throw new AppOperationError('La cantidad a iniciar no está disponible.', 409)
    }
    const opening = item.startedQty <= item.preparedQty
    item.startedQty += qty
    if (opening || !item.preparationStartedAt) {
      item.preparationStartedAt = isoNow()
    }
    Object.assign(item, deriveKitchenQuantities(item))
    item.status = 'IN_PREPARATION'
    item.statusLabel = 'En preparación'
    return clone(item)
  },

  async markReady(id: string, quantity?: number): Promise<KitchenItem> {
    await wait()
    const item = requireItem(id)
    const available = item.preparingQty
    if (available < 1) {
      throw new AppOperationError('Inicia la preparación antes de marcar el producto como preparado.', 409)
    }
    const qty = quantity ?? available
    if (qty < 1 || qty > available) {
      throw new AppOperationError('La cantidad a preparar no está disponible.', 409)
    }
    item.preparedQty += qty
    item.readyAt = isoNow()
    Object.assign(item, deriveKitchenQuantities(item))
    return clone(applyReady(item))
  },

  async releaseCoordination(id: string): Promise<KitchenItem> {
    await wait()
    const item = requireItem(id)
    if (item.status !== 'WAITING_COORDINATION' && item.status !== 'READY') {
      throw new AppOperationError('El plato no está esperando coordinación.', 409)
    }
    const now = isoNow()
    item.status = 'READY_TO_SERVE'
    item.readyAt = item.readyAt ?? now
    item.readyToServeAt = now
    pushReadyToast([item])
    return clone(item)
  },

  async releaseGroup(tableSessionId: string, accountId: string, serviceCourse: ServiceCourse): Promise<KitchenItem[]> {
    await wait()
    const now = isoNow()
    const updated: KitchenItem[] = []
    db.items = db.items.map((item) => {
      if (item.tableSessionId !== tableSessionId || item.accountId !== accountId || item.serviceCourse !== serviceCourse) {
        return item
      }
      if (item.status === 'READY' || item.status === 'WAITING_COORDINATION') {
        const next = { ...item, status: 'READY_TO_SERVE' as const, readyAt: item.readyAt ?? now, readyToServeAt: now }
        updated.push(next)
        return next
      }
      return item
    })
    pushReadyToast(updated)
    return clone(updated)
  },

  async serveItem(id: string, quantity?: number): Promise<KitchenItem> {
    await wait()
    const item = requireItem(id)
    const available = item.toServeQty > 0 ? item.toServeQty : item.status === 'READY_TO_SERVE' ? item.quantity - item.servedQty : 0
    if (available < 1) {
      throw new AppOperationError('No hay unidades liberadas pendientes de entregar.', 409)
    }
    const qty = quantity ?? available
    if (qty < 1 || qty > available) {
      throw new AppOperationError('La cantidad a entregar no está disponible.', 409)
    }
    item.servedQty += qty
    item.servedAt = item.servedAt ?? isoNow()
    Object.assign(item, deriveKitchenQuantities(item))
    if (item.servedQty >= item.quantity) {
      item.status = 'SERVED'
    }
    return clone(item)
  },

  async serveGroup(ids: string[]): Promise<KitchenItem[]> {
    const served: KitchenItem[] = []
    for (const id of ids) {
      served.push(await kitchenMockRepository.serveItem(id))
    }
    return served
  },

  async serveOrder(orderId: string): Promise<KitchenItem[]> {
    await wait()
    const items = db.items.filter((item) => item.orderId === orderId && item.status !== 'CANCELLED' && item.status !== 'REJECTED')
    if (items.some((item) => item.toPrepareQty > 0)) {
      throw new AppOperationError('Todavía faltan unidades por preparar en esta comanda.', 409)
    }
    if (items.some((item) => item.serviceMode === 'AS_READY')) {
      throw new AppOperationError('Esta comanda es de entrega individual.', 409)
    }
    const served: KitchenItem[] = []
    for (const item of items) {
      item.releasedQty = item.preparedQty
      Object.assign(item, deriveKitchenQuantities(item))
      item.status = 'READY_TO_SERVE'
      served.push(await kitchenMockRepository.serveItem(item.id))
    }
    return served
  },

  async cancelItem(id: string, payload: KitchenReasonPayload): Promise<KitchenItem> {
    await wait()
    const item = requireItem(id)
    if (item.status === 'DRAFT' as string) {
      throw new AppOperationError('Los productos en borrador no pertenecen al KDS.', 409)
    }
    if (item.status === 'PENDING' || item.status === 'IN_PREPARATION') {
      if (!payload.reasonId) {
        throw new SettingsValidationError({ reasonId: 'Selecciona un motivo' })
      }
      item.status = 'CANCELLED'
      item.cancelledAt = isoNow()
      item.cancellationReasonName = payload.reasonName ?? 'Cancelado en cocina'
      return clone(item)
    }
    throw new AppOperationError('Este estado requiere autorización adicional para cancelar.', 409)
  },

  async rejectItem(id: string, payload: KitchenReasonPayload): Promise<KitchenItem> {
    await wait()
    const item = requireItem(id)
    if (item.status !== 'PENDING' && item.status !== 'IN_PREPARATION') {
      throw new AppOperationError('Solo se puede rechazar un plato pendiente o en preparación.', 409)
    }
    if (!payload.reasonId) {
      throw new SettingsValidationError({ reasonId: 'Selecciona un motivo' })
    }
    item.status = 'REJECTED'
    item.rejectedAt = isoNow()
    item.rejectionReasonName = payload.reasonName ?? 'Rechazado por cocina'
    item.notes = payload.note ?? item.notes
    return clone(item)
  },

  async getItemHistory(id: string): Promise<KitchenItemHistory> {
    await wait()
    return buildItemHistory(clone(requireItem(id)))
  },

  async updateServiceMode(tableSessionId: string, serviceMode: ServiceMode): Promise<void> {
    await wait()
    db.items = db.items.map((item) => (item.tableSessionId === tableSessionId ? { ...item, serviceMode } : item))
  },

  drainToasts() {
    const toasts = clone(db.toasts)
    db.toasts = []
    return toasts
  },
}
