import { settingsMockRepository } from '@/modules/settings/services/settings.mocks'
import {
  CATALOG_ALLERGENS,
  CATALOG_MODIFIER_GROUPS,
  CATEGORY_SHORT_NAME,
  DISH_ALLERGEN_TO_ID,
  DISH_MODIFIER_TO_GROUP,
  PRODUCT_IMAGES,
  SEED_WAITERS,
  isIngredientRestrictionGroup,
} from '@/modules/tables/constants/catalog'
import { GENERAL_ACCOUNT_NAME } from '@/modules/tables/constants/labels'
import type { FloorTable } from '@/modules/settings/types/settings.types'
import type { Dish } from '@/modules/settings/types/settings.types'
import type {
  Account,
  AccountItemAllocation,
  AddOrderItemPayload,
  CancelOrderItemPayload,
  CloseTableResult,
  CreateAccountPayload,
  Diner,
  FloorWaiter,
  OpenTablePayload,
  Order,
  OrderItem,
  OrderItemModifier,
  Payment,
  PaymentMethodRef,
  PreBill,
  Product,
  ProductCatalog,
  RegisterPaymentsPayload,
  SplitAccountPayload,
  Table,
  TableServiceSnapshot,
  TableSession,
  UpdateDraftPayload,
  UpdateOrderItemPayload,
  SendOrderPayload,
} from '@/modules/tables/types'
import { formatTableCode, money, sumMoney } from '@/modules/tables/utils/formatters'
import { inheritedServiceMode } from '@/modules/tables/utils/orderDelivery'
import { AppOperationError, SettingsValidationError } from '@/utils/errorHandler'

const DELAY_MS = 60

function wait(ms = DELAY_MS): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}

interface PricingContext {
  taxPercent: number
  includeTaxInPrices: boolean
  serviceChargePercent: number
}

interface OperationalDb {
  sessions: TableSession[]
  diners: Diner[]
  accounts: Account[]
  orders: Order[]
  items: OrderItem[]
  allocations: AccountItemAllocation[]
  payments: Payment[]
  paymentOps: Record<string, Payment[]>
  billRequestedSessionIds: Set<string>
  nextOrderNumber: number
  seeded: boolean
}

function emptyDb(): OperationalDb {
  return {
    sessions: [],
    diners: [],
    accounts: [],
    orders: [],
    items: [],
    allocations: [],
    payments: [],
    paymentOps: {},
    billRequestedSessionIds: new Set(),
    nextOrderNumber: 1042,
    seeded: false,
  }
}

let db = emptyDb()

function clone<T>(value: T): T {
  return structuredClone(value)
}

function requireFound<T>(value: T | undefined, message: string): T {
  if (!value) {
    throw new AppOperationError(message, 404)
  }
  return value
}

async function pricing(): Promise<PricingContext> {
  const [taxes, restaurant] = await Promise.all([settingsMockRepository.getTaxes(), settingsMockRepository.getRestaurant()])
  return {
    taxPercent: taxes.igvPercent,
    includeTaxInPrices: taxes.includeTaxInPrices,
    serviceChargePercent: restaurant.applyServiceChargeToAllAccounts ? restaurant.serviceChargePercent : 0,
  }
}

function breakdown(gross: number, ctx: PricingContext) {
  const serviceCharge = money(gross * (ctx.serviceChargePercent / 100))
  if (ctx.includeTaxInPrices) {
    const subtotal = money(gross / (1 + ctx.taxPercent / 100))
    const taxAmount = money(gross - subtotal)
    return { subtotal, taxAmount, serviceCharge, total: money(gross + serviceCharge) }
  }
  const taxAmount = money(gross * (ctx.taxPercent / 100))
  return { subtotal: money(gross), taxAmount, serviceCharge, total: money(gross + taxAmount + serviceCharge) }
}

function itemLineTotal(item: Pick<OrderItem, 'unitPrice' | 'quantity' | 'modifiers'>): number {
  const extras = sumMoney(item.modifiers.map((modifier) => modifier.priceDelta))
  return money((item.unitPrice + extras) * item.quantity)
}

function configuredLine(
  product: Product,
  catalog: ProductCatalog,
  payload: Pick<AddOrderItemPayload, 'modifiers' | 'removedIngredients'>,
): { modifiers: OrderItemModifier[]; removedIngredients: string[] } {
  const productGroups = catalog.modifierGroups.filter((group) => product.modifierGroupIds.includes(group.id))
  const modifiers: OrderItemModifier[] = []
  const selectedByGroup = new Map<string, string[]>()
  for (const modifier of payload.modifiers) {
    const group = productGroups.find((item) => item.id === modifier.groupId && !isIngredientRestrictionGroup(item))
    const option = group?.options.find((item) => item.id === modifier.optionId)
    if (!group || !option) {
      throw new AppOperationError('Hay un modificador que ya no aplica a este producto.')
    }
    const current = selectedByGroup.get(group.id) ?? []
    if (group.selection === 'single' && current.length >= 1) {
      throw new AppOperationError(`Solo puedes elegir una opción en ${group.name}.`)
    }
    if (group.maxSelect && current.length >= group.maxSelect) {
      throw new AppOperationError(`Puedes elegir hasta ${group.maxSelect} opciones en ${group.name}.`)
    }
    selectedByGroup.set(group.id, [...current, option.id])
    modifiers.push({
      groupId: group.id,
      groupName: group.name,
      optionId: option.id,
      optionName: option.name,
      priceDelta: option.priceDelta,
    })
  }
  for (const group of productGroups) {
    if (isIngredientRestrictionGroup(group)) {
      continue
    }
    if (group.required && (selectedByGroup.get(group.id)?.length ?? 0) < 1) {
      throw new SettingsValidationError({ modifiers: `Selecciona una opción en ${group.name}.` })
    }
  }
  const restrictionGroup = productGroups.find(isIngredientRestrictionGroup)
  const allowedNames = new Set((restrictionGroup?.options ?? []).map((option) => option.name))
  const removedIngredients = payload.removedIngredients.filter((name) => allowedNames.has(name))
  return { modifiers, removedIngredients }
}

function hydrateOrder(order: Order): Order {
  const items = db.items.filter((item) => item.orderId === order.id)
  return { ...order, items: clone(items) }
}

function recalcAccount(account: Account, ctx: PricingContext) {
  if (account.status === 'CANCELLED') {
    return
  }
  const gross = sumMoney(
    db.allocations
      .filter((allocation) => allocation.accountId === account.id)
      .map((allocation) => allocation.amount),
  )
  const paidAmount = sumMoney(
    db.payments.filter((payment) => payment.accountId === account.id).map((payment) => payment.amount),
  )
  const priced = breakdown(gross, ctx)
  account.subtotal = priced.subtotal
  account.taxAmount = priced.taxAmount
  account.serviceCharge = priced.serviceCharge
  account.total = priced.total
  account.paidAmount = paidAmount
  account.pendingBalance = money(Math.max(0, priced.total - paidAmount))
  if (priced.total <= 0 && paidAmount <= 0) {
    account.status = 'OPEN'
  } else if (account.pendingBalance <= 0) {
    account.status = 'PAID'
  } else if (paidAmount > 0) {
    account.status = 'PARTIALLY_PAID'
  } else {
    account.status = 'OPEN'
  }
}

function recalcSession(sessionId: string, ctx: PricingContext) {
  for (const account of db.accounts.filter((item) => item.sessionId === sessionId)) {
    recalcAccount(account, ctx)
  }
  const session = db.sessions.find((item) => item.id === sessionId)
  if (!session) {
    return
  }
  session.commandCount = db.orders.filter((order) => order.sessionId === sessionId && order.status !== 'DRAFT').length
  session.consumedTotal = sumMoney(
    db.accounts.filter((account) => account.sessionId === sessionId && account.status !== 'CANCELLED').map((account) => account.total),
  )
}

function openSessionFor(tableId: string): TableSession | undefined {
  return db.sessions.find((session) => session.tableId === tableId && session.status === 'OPEN')
}

function tableStatus(tableId: string, isActive: boolean): Table['status'] {
  if (!isActive) {
    return 'OUT_OF_SERVICE'
  }
  const session = openSessionFor(tableId)
  if (!session) {
    return 'AVAILABLE'
  }
  const accounts = db.accounts.filter((account) => account.sessionId === session.id && account.status !== 'CANCELLED')
  const hasPartial = accounts.some((account) => account.status === 'PARTIALLY_PAID')
  if (hasPartial || db.billRequestedSessionIds.has(session.id)) {
    return 'PAYMENT_PENDING'
  }
  return 'OCCUPIED'
}

function mapFloorTable(floor: FloorTable): Table {
  const session = openSessionFor(floor.id)
  const accounts = session
    ? db.accounts.filter((account) => account.sessionId === session.id && account.status !== 'CANCELLED')
    : []
  const pendingBalance = sumMoney(accounts.map((account) => account.pendingBalance))
  const status = tableStatus(floor.id, floor.isActive)
  return {
    id: floor.id,
    code: formatTableCode(floor.name),
    name: floor.name,
    capacity: floor.seats,
    status,
    isActive: floor.isActive,
    occupiedSince: session?.openedAt ?? null,
    dinerCount: session?.dinerCount ?? null,
    waiterName: session?.waiterName ?? null,
    waiterId: session?.waiterId ?? null,
    currentSessionId: session?.id ?? null,
    pendingBalance,
    readyToServeQty: 0,
    pendingPrepQty: 0,
    waitingReleaseQty: 0,
    preparingQty: 0,
  }
}

async function mapTable(floorId: string): Promise<Table> {
  const floors = await settingsMockRepository.listTables()
  const floor = requireFound(
    floors.find((item) => item.id === floorId),
    'La mesa no existe.',
  )
  return mapFloorTable(floor)
}

async function listMappedTables(): Promise<Table[]> {
  const floors = await settingsMockRepository.listTables()
  return floors.map((floor) => mapFloorTable(floor)).sort((a, b) => a.code.localeCompare(b.code, 'es'))
}

function buildProduct(dish: Dish, areas: Awaited<ReturnType<typeof settingsMockRepository.listKitchenAreas>>): Product {
  const area = areas.find((item) => item.id === dish.kitchenAreaId)
  return {
    id: dish.id,
    name: dish.name,
    description: dish.description,
    price: dish.salePrice,
    categoryId: dish.category,
    categoryName: dish.category,
    kitchenAreaId: dish.kitchenAreaId,
    kitchenAreaName: area?.name ?? 'Cocina',
    kitchenAreaColor: area?.color ?? 'slate',
    imageUrl: PRODUCT_IMAGES[dish.id] ?? null,
    available: true,
    timeMinutes: dish.timeMinutes,
    allergenIds: dish.allergens.map((allergen) => DISH_ALLERGEN_TO_ID[allergen]).filter(Boolean),
    modifierGroupIds: dish.modifiers.map((modifier) => DISH_MODIFIER_TO_GROUP[modifier]).filter(Boolean),
  }
}

async function loadCatalog(): Promise<{ catalog: ProductCatalog; productsById: Map<string, Product> }> {
  const [dishes, areas] = await Promise.all([
    settingsMockRepository.listDishes({ page: 1, pageSize: 100, sortBy: 'name' }),
    settingsMockRepository.listKitchenAreas(),
  ])
  const products = dishes.items.map((dish) => buildProduct(dish, areas))
  const categoryMap = new Map<string, { id: string; name: string; shortName: string }>()
  for (const product of products) {
    if (!categoryMap.has(product.categoryId)) {
      categoryMap.set(product.categoryId, {
        id: product.categoryId,
        name: product.categoryName,
        shortName: CATEGORY_SHORT_NAME[product.categoryName] ?? product.categoryName,
      })
    }
  }
  return {
    catalog: {
      products,
      categories: [...categoryMap.values()],
      modifierGroups: CATALOG_MODIFIER_GROUPS,
      allergens: CATALOG_ALLERGENS,
      kitchenAreas: areas.map((area) => ({
        id: area.id,
        name: area.name,
        color: area.color,
        targetTimeMinutes: area.targetTimeMinutes,
      })),
    },
    productsById: new Map(products.map((product) => [product.id, product])),
  }
}

async function seedIfNeeded() {
  if (db.seeded) {
    return
  }
  db.seeded = true
  const ctx = await pricing()
  const { productsById } = await loadCatalog()

  const occupied = await createSeedSession({
    tableId: 'tbl-3',
    dinerCount: 4,
    waiterId: 'waiter-1',
    waiterName: 'Juan Pérez',
    notes: 'Cumpleaños, mesa junto a la ventana.',
    openedAt: minutesAgo(48),
    billRequested: false,
  })

  const draftless = await createSeedSession({
    tableId: 'tbl-6',
    dinerCount: 2,
    waiterId: 'waiter-2',
    waiterName: 'María López',
    notes: '',
    openedAt: minutesAgo(12),
    billRequested: false,
  })
  void draftless

  const paying = await createSeedSession({
    tableId: 'tbl-8',
    dinerCount: 3,
    waiterId: 'waiter-1',
    waiterName: 'Juan Pérez',
    notes: '',
    openedAt: minutesAgo(95),
    billRequested: true,
  })

  const lomo = productsById.get('dish-12')
  const ceviche = productsById.get('dish-2')
  const chicha = productsById.get('dish-9')
  const general = db.accounts.find((account) => account.sessionId === occupied.id && account.isGeneral)
  if (lomo && ceviche && chicha && general) {
    const order = createOrder(occupied, 'SENT', minutesAgo(40), minutesAgo(40))
    addSeedItem({
      order,
      account: general,
      product: lomo,
      quantity: 1,
      status: 'IN_PREPARATION',
      modifiers: [
        { groupId: 'mod-cooking', groupName: 'Término', optionId: 'term-three-quarters', optionName: '3/4', priceDelta: 0 },
        { groupId: 'mod-sides', groupName: 'Acompañamiento', optionId: 'side-fries', optionName: 'Papas', priceDelta: 0 },
        { groupId: 'mod-sides', groupName: 'Acompañamiento', optionId: 'side-rice', optionName: 'Arroz', priceDelta: 0 },
      ],
      sentAt: minutesAgo(40),
      startedAt: minutesAgo(32),
    })
    addSeedItem({
      order,
      account: general,
      product: ceviche,
      quantity: 1,
      status: 'READY',
      modifiers: [{ groupId: 'mod-spice', groupName: 'Nivel de picante', optionId: 'spice-medium', optionName: 'Medio', priceDelta: 0 }],
      sentAt: minutesAgo(40),
      startedAt: minutesAgo(36),
      readyAt: minutesAgo(22),
    })
    addSeedItem({
      order,
      account: general,
      product: chicha,
      quantity: 2,
      status: 'SERVED',
      modifiers: [],
      sentAt: minutesAgo(40),
      startedAt: minutesAgo(39),
      readyAt: minutesAgo(36),
      servedAt: minutesAgo(30),
    })
  }

  const payingAccount = db.accounts.find((account) => account.sessionId === paying.id && account.isGeneral)
  const causa = productsById.get('dish-7')
  const suspiro = productsById.get('dish-10')
  if (payingAccount && causa && suspiro) {
    const order = createOrder(paying, 'COMPLETED', minutesAgo(80), minutesAgo(80))
    addSeedItem({
      order,
      account: payingAccount,
      product: causa,
      quantity: 2,
      status: 'SERVED',
      modifiers: [],
      sentAt: minutesAgo(80),
      startedAt: minutesAgo(78),
      readyAt: minutesAgo(70),
      servedAt: minutesAgo(65),
    })
    addSeedItem({
      order,
      account: payingAccount,
      product: suspiro,
      quantity: 2,
      status: 'SERVED',
      modifiers: [],
      sentAt: minutesAgo(80),
      startedAt: minutesAgo(70),
      readyAt: minutesAgo(62),
      servedAt: minutesAgo(55),
    })
  }

  recalcSession(occupied.id, ctx)
  recalcSession(paying.id, ctx)
}

async function createSeedSession(input: {
  tableId: string
  dinerCount: number
  waiterId: string
  waiterName: string
  notes: string
  openedAt: string
  billRequested: boolean
}): Promise<TableSession> {
  const session: TableSession = {
    id: createId('ses'),
    tableId: input.tableId,
    waiterId: input.waiterId,
    waiterName: input.waiterName,
    dinerCount: input.dinerCount,
    notes: input.notes,
    serviceMode: 'COORDINATED',
    openedAt: input.openedAt,
    closedAt: null,
    status: 'OPEN',
    commandCount: 0,
    consumedTotal: 0,
  }
  db.sessions.push(session)
  db.accounts.push(makeAccount(session, GENERAL_ACCOUNT_NAME, input.dinerCount, true))
  if (input.billRequested) {
    db.billRequestedSessionIds.add(session.id)
  }
  return session
}

function makeAccount(session: TableSession, name: string, dinerCount: number, isGeneral: boolean): Account {
  return {
    id: createId('acc'),
    sessionId: session.id,
    tableId: session.tableId,
    name,
    dinerCount,
    assignedDinerIds: [],
    status: 'OPEN',
    subtotal: 0,
    taxAmount: 0,
    serviceCharge: 0,
    total: 0,
    paidAmount: 0,
    pendingBalance: 0,
    isGeneral,
  }
}

function createOrder(session: TableSession, status: Order['status'], createdAt: string, sentAt: string | null): Order {
  const order: Order = {
    id: createId('ord'),
    number: db.nextOrderNumber,
    sessionId: session.id,
    tableId: session.tableId,
    status,
    notes: '',
    serviceMode: null,
    createdAt,
    sentAt,
    items: [],
  }
  db.nextOrderNumber += 1
  db.orders.push(order)
  return order
}

function addSeedItem(input: {
  order: Order
  account: Account
  product: Product
  quantity: number
  status: OrderItem['status']
  modifiers: OrderItem['modifiers']
  sentAt: string | null
  startedAt?: string
  readyAt?: string
  servedAt?: string
}) {
  const item: OrderItem = {
    id: createId('itm'),
    orderId: input.order.id,
    accountId: input.account.id,
    productId: input.product.id,
    productName: input.product.name,
    productImageUrl: input.product.imageUrl,
    kitchenAreaId: input.product.kitchenAreaId,
    kitchenAreaName: input.product.kitchenAreaName,
    kitchenAreaColor: input.product.kitchenAreaColor,
    unitPrice: input.product.price,
    quantity: input.quantity,
    lineTotal: 0,
    modifiers: input.modifiers,
    removedIngredients: [],
    allergenIds: [],
    allergenWarning: false,
    allergenAcknowledged: false,
    notes: '',
    status: input.status,
    sentAt: input.sentAt,
    startedAt: input.startedAt ?? null,
    readyAt: input.readyAt ?? null,
    servedAt: input.servedAt ?? null,
    cancelledAt: null,
    cancellationReasonId: null,
    cancellationReasonName: null,
    cancellationNote: null,
    startedQty: 0,
    preparedQty: 0,
    releasedQty: 0,
    servedQty: 0,
    toPrepareQty: input.status === 'DRAFT' ? 0 : input.quantity,
    toReleaseQty: 0,
    toServeQty: 0,
    serviceMode: null,
    serviceCourse: null,
  }
  item.lineTotal = itemLineTotal(item)
  db.items.push(item)
  db.allocations.push({
    id: createId('alc'),
    accountId: input.account.id,
    orderItemId: item.id,
    quantity: item.quantity,
    amount: item.lineTotal,
  })
}

function assertAccountOpen(account: Account) {
  if (account.status === 'PAID') {
    throw new AppOperationError('No se puede modificar una cuenta ya pagada.')
  }
  if (account.status === 'CANCELLED') {
    throw new AppOperationError('La cuenta está anulada.')
  }
}

function getDraft(sessionId: string): Order | undefined {
  return db.orders.find((order) => order.sessionId === sessionId && order.status === 'DRAFT')
}

async function snapshot(tableId: string): Promise<TableServiceSnapshot> {
  const ctx = await pricing()
  const table = await mapTable(tableId)
  const session = openSessionFor(tableId) ?? null
  if (session) {
    recalcSession(session.id, ctx)
  }
  const sessionId = session?.id
  return {
    table,
    session: session ? clone(session) : null,
    diners: sessionId ? clone(db.diners.filter((diner) => diner.sessionId === sessionId)) : [],
    accounts: sessionId ? clone(db.accounts.filter((account) => account.sessionId === sessionId)) : [],
    allocations: sessionId
      ? clone(
          db.allocations.filter((allocation) =>
            db.accounts.some((account) => account.id === allocation.accountId && account.sessionId === sessionId),
          ),
        )
      : [],
    orders: sessionId
      ? db.orders
          .filter((order) => order.sessionId === sessionId)
          .map((order) => hydrateOrder(order))
          .sort((a, b) => a.number - b.number)
      : [],
    payments: sessionId
      ? clone(
          db.payments.filter((payment) =>
            db.accounts.some((account) => account.id === payment.accountId && account.sessionId === sessionId),
          ),
        )
      : [],
    taxPercent: ctx.taxPercent,
    includeTaxInPrices: ctx.includeTaxInPrices,
    serviceChargePercent: ctx.serviceChargePercent,
  }
}

export const tablesMockRepository = {
  async listTables(): Promise<Table[]> {
    await wait()
    await seedIfNeeded()
    return listMappedTables()
  },

  async getTable(tableId: string): Promise<Table> {
    await wait()
    await seedIfNeeded()
    return mapTable(tableId)
  },

  async getService(tableId: string): Promise<TableServiceSnapshot> {
    await wait()
    await seedIfNeeded()
    return snapshot(tableId)
  },

  async listWaiters(): Promise<FloorWaiter[]> {
    await wait(80)
    return clone(SEED_WAITERS)
  },

  async getCatalog(): Promise<ProductCatalog> {
    await wait()
    const { catalog } = await loadCatalog()
    return catalog
  },

  async listPaymentMethods(): Promise<PaymentMethodRef[]> {
    await wait(80)
    const methods = await settingsMockRepository.listPaymentMethods()
    return methods
      .filter((method) => method.isActive)
      .map((method) => ({
        id: method.id,
        code: method.code,
        name: method.name,
        description: method.description,
        requiresReference: method.requiresReference,
        allowsChange: method.allowsChange,
      }))
  },

  async openTable(payload: OpenTablePayload): Promise<TableServiceSnapshot> {
    await wait()
    await seedIfNeeded()
    const table = await mapTable(payload.tableId)
    if (table.status === 'OUT_OF_SERVICE') {
      throw new AppOperationError('La mesa está fuera de servicio.')
    }
    if (table.status !== 'AVAILABLE') {
      throw new AppOperationError('La mesa ya está ocupada.')
    }
    if (payload.dinerCount < 1) {
      throw new SettingsValidationError({ dinerCount: 'Indica al menos 1 comensal' })
    }
    if (payload.dinerCount > table.capacity) {
      throw new SettingsValidationError({
        dinerCount: `La capacidad máxima de ${table.code} es ${table.capacity} personas.`,
      })
    }
    if (!payload.waiterId || !payload.waiterName) {
      throw new SettingsValidationError({ waiterId: 'Selecciona el mesero responsable' })
    }

    const session: TableSession = {
      id: createId('ses'),
      tableId: payload.tableId,
      waiterId: payload.waiterId,
      waiterName: payload.waiterName,
      dinerCount: payload.dinerCount,
      notes: payload.notes?.trim() ?? '',
      serviceMode: payload.serviceMode ?? 'COORDINATED',
      openedAt: new Date().toISOString(),
      closedAt: null,
      status: 'OPEN',
      commandCount: 0,
      consumedTotal: 0,
    }
    db.sessions.push(session)
    db.accounts.push(makeAccount(session, GENERAL_ACCOUNT_NAME, payload.dinerCount, true))
    return snapshot(payload.tableId)
  },

  async createAccount(payload: CreateAccountPayload): Promise<Account> {
    await wait()
    await seedIfNeeded()
    const session = requireFound(
      db.sessions.find((item) => item.id === payload.sessionId && item.status === 'OPEN'),
      'La sesión de mesa no está abierta.',
    )
    const name = payload.name.trim()
    if (!name) {
      throw new SettingsValidationError({ name: 'El nombre de la cuenta es obligatorio' })
    }
    const account = makeAccount(session, name, payload.dinerCount, false)
    account.assignedDinerIds = payload.assignedDinerIds ?? []
    db.accounts.push(account)
    return clone(account)
  },

  async getOrCreateDraft(sessionId: string): Promise<Order> {
    await wait(80)
    await seedIfNeeded()
    const session = requireFound(
      db.sessions.find((item) => item.id === sessionId && item.status === 'OPEN'),
      'La sesión de mesa no está abierta.',
    )
    const existing = getDraft(sessionId)
    if (existing) {
      return hydrateOrder(existing)
    }
    const order = createOrder(session, 'DRAFT', new Date().toISOString(), null)
    db.billRequestedSessionIds.delete(sessionId)
    return hydrateOrder(order)
  },

  async addItem(payload: AddOrderItemPayload): Promise<OrderItem> {
    await wait()
    await seedIfNeeded()
    const order = requireFound(
      db.orders.find((item) => item.id === payload.orderId),
      'La comanda no existe.',
    )
    if (order.status !== 'DRAFT') {
      throw new AppOperationError('Solo se pueden agregar productos a un borrador.')
    }
    const account = requireFound(
      db.accounts.find((item) => item.id === payload.accountId),
      'La cuenta no existe.',
    )
    assertAccountOpen(account)
    const { productsById, catalog } = await loadCatalog()
    const product = requireFound(productsById.get(payload.productId), 'El producto no está disponible.')
    if (!product.available) {
      throw new AppOperationError('El producto no está disponible.')
    }
    if (payload.quantity < 1) {
      throw new SettingsValidationError({ quantity: 'La cantidad mínima es 1' })
    }
    const configured = configuredLine(product, catalog, payload)

    const warning = payload.allergenIds.some((id) => product.allergenIds.includes(id))
    const removed = configured.removedIngredients
    const item: OrderItem = {
      id: createId('itm'),
      orderId: order.id,
      accountId: account.id,
      productId: product.id,
      productName: product.name,
      productImageUrl: product.imageUrl,
      kitchenAreaId: product.kitchenAreaId,
      kitchenAreaName: product.kitchenAreaName,
      kitchenAreaColor: product.kitchenAreaColor,
      unitPrice: product.price,
      quantity: payload.quantity,
      lineTotal: 0,
      modifiers: configured.modifiers,
      removedIngredients: removed,
      allergenIds: payload.allergenIds,
      allergenWarning: warning,
      allergenAcknowledged: Boolean(payload.allergenAcknowledged),
      notes: payload.notes?.trim() ?? '',
      status: 'DRAFT',
      sentAt: null,
      startedAt: null,
      readyAt: null,
      servedAt: null,
      cancelledAt: null,
      cancellationReasonId: null,
      cancellationReasonName: null,
      cancellationNote: null,
      startedQty: 0,
      preparedQty: 0,
      releasedQty: 0,
      servedQty: 0,
      toPrepareQty: 0,
      toReleaseQty: 0,
      toServeQty: 0,
      serviceMode: null,
      serviceCourse: null,
    }
    item.lineTotal = itemLineTotal(item)
    db.items.push(item)
    db.allocations.push({
      id: createId('alc'),
      accountId: account.id,
      orderItemId: item.id,
      quantity: item.quantity,
      amount: item.lineTotal,
    })
    const ctx = await pricing()
    recalcSession(order.sessionId, ctx)
    return clone(item)
  },

  async updateItem(itemId: string, payload: UpdateOrderItemPayload): Promise<OrderItem> {
    await wait()
    await seedIfNeeded()
    const item = requireFound(
      db.items.find((row) => row.id === itemId),
      'El producto no existe.',
    )
    if (item.status !== 'DRAFT') {
      throw new AppOperationError('Solo se puede editar un producto en borrador.')
    }
    if (payload.quantity !== undefined) {
      if (payload.quantity < 1) {
        throw new SettingsValidationError({ quantity: 'La cantidad mínima es 1' })
      }
      item.quantity = payload.quantity
    }
    if (payload.modifiers || payload.removedIngredients) {
      const { productsById, catalog } = await loadCatalog()
      const product = requireFound(productsById.get(item.productId), 'El producto no está disponible.')
      const configured = configuredLine(product, catalog, {
        modifiers: payload.modifiers ?? item.modifiers,
        removedIngredients: payload.removedIngredients ?? item.removedIngredients,
      })
      item.modifiers = configured.modifiers
      item.removedIngredients = configured.removedIngredients
    }
    if (payload.allergenIds) {
      const { productsById } = await loadCatalog()
      const product = productsById.get(item.productId)
      item.allergenIds = payload.allergenIds
      item.allergenWarning = Boolean(product && payload.allergenIds.some((id) => product.allergenIds.includes(id)))
    }
    if (payload.allergenAcknowledged !== undefined) {
      item.allergenAcknowledged = payload.allergenAcknowledged
    }
    if (payload.notes !== undefined) {
      item.notes = payload.notes
    }
    if (payload.accountId) {
      const account = requireFound(
        db.accounts.find((row) => row.id === payload.accountId),
        'La cuenta no existe.',
      )
      assertAccountOpen(account)
      item.accountId = account.id
      for (const allocation of db.allocations.filter((row) => row.orderItemId === item.id)) {
        allocation.accountId = account.id
      }
    }
    item.lineTotal = itemLineTotal(item)
    const allocations = db.allocations.filter((row) => row.orderItemId === item.id)
    if (allocations.length === 1 && allocations[0]) {
      allocations[0].quantity = item.quantity
      allocations[0].amount = item.lineTotal
    }
    const order = requireFound(
      db.orders.find((row) => row.id === item.orderId),
      'La comanda no existe.',
    )
    const ctx = await pricing()
    recalcSession(order.sessionId, ctx)
    return clone(item)
  },

  async removeItem(itemId: string): Promise<void> {
    await wait()
    await seedIfNeeded()
    const item = requireFound(
      db.items.find((row) => row.id === itemId),
      'El producto no existe.',
    )
    if (item.status !== 'DRAFT') {
      throw new AppOperationError('Solo se puede eliminar un producto en borrador.')
    }
    const order = requireFound(
      db.orders.find((row) => row.id === item.orderId),
      'La comanda no existe.',
    )
    db.items = db.items.filter((row) => row.id !== itemId)
    db.allocations = db.allocations.filter((row) => row.orderItemId !== itemId)
    const ctx = await pricing()
    recalcSession(order.sessionId, ctx)
  },

  async updateDraft(orderId: string, payload: UpdateDraftPayload): Promise<Order> {
    await wait()
    await seedIfNeeded()
    const order = requireFound(
      db.orders.find((row) => row.id === orderId),
      'La comanda no existe.',
    )
    if (order.status !== 'DRAFT') {
      throw new AppOperationError('Solo se puede actualizar un borrador.')
    }
    const session = requireFound(
      db.sessions.find((row) => row.id === order.sessionId && row.status === 'OPEN'),
      'La sesión de mesa no está abierta.',
    )
    void session
    order.serviceMode = payload.serviceMode
    return hydrateOrder(order)
  },

  async sendOrder(orderId: string, payload?: SendOrderPayload): Promise<Order> {
    await wait()
    await seedIfNeeded()
    const order = requireFound(
      db.orders.find((row) => row.id === orderId),
      'La comanda no existe.',
    )
    if (order.status !== 'DRAFT') {
      throw new AppOperationError('La comanda ya fue enviada.')
    }
    const session = requireFound(
      db.sessions.find((row) => row.id === order.sessionId && row.status === 'OPEN'),
      'La mesa ya no está abierta.',
    )
    const items = db.items.filter((item) => item.orderId === order.id && item.status !== 'CANCELLED')
    if (items.length === 0) {
      throw new AppOperationError('Agrega al menos un producto antes de enviar a cocina.')
    }
    const { productsById, catalog } = await loadCatalog()
    for (const item of items) {
      const product = productsById.get(item.productId)
      if (!product) {
        throw new AppOperationError(`${item.productName} ya no está en el catálogo. Revisa el pedido.`)
      }
      if (!product.available) {
        throw new AppOperationError(`${item.productName} ya no está disponible.`)
      }
      if (Math.abs(product.price - item.unitPrice) > 0.009) {
        throw new AppOperationError(
          `El precio de ${item.productName} cambió. Revisa el pedido actualizado.`,
        )
      }
      configuredLine(product, catalog, item)
    }
    const mode = payload?.serviceMode ?? order.serviceMode ?? inheritedServiceMode(session)
    const now = new Date().toISOString()
    order.status = 'SENT'
    order.sentAt = now
    order.serviceMode = mode
    for (const item of items) {
      item.status = 'PENDING'
      item.sentAt = now
      item.serviceMode = mode
    }
    const ctx = await pricing()
    recalcSession(order.sessionId, ctx)
    db.billRequestedSessionIds.delete(order.sessionId)
    return hydrateOrder(order)
  },

  async cancelItem(payload: CancelOrderItemPayload): Promise<OrderItem> {
    await wait()
    await seedIfNeeded()
    const item = requireFound(
      db.items.find((row) => row.id === payload.itemId),
      'El producto no existe.',
    )
    if (item.status === 'DRAFT') {
      throw new AppOperationError('Los borradores se eliminan, no se cancelan.')
    }
    if (item.status === 'CANCELLED' || item.status === 'SERVED') {
      throw new AppOperationError('Este producto ya no se puede cancelar.')
    }
    const reasons = await settingsMockRepository.listReasons('cancellation')
    const reason = requireFound(
      reasons.find((row) => row.id === payload.reasonId && row.isActive),
      'Selecciona un motivo de cancelación válido.',
    )
    if (reason.requiresNote && !payload.note?.trim()) {
      throw new SettingsValidationError({ note: 'Este motivo requiere una observación.' })
    }
    item.status = 'CANCELLED'
    item.cancelledAt = new Date().toISOString()
    item.cancellationReasonId = reason.id
    item.cancellationReasonName = reason.name
    item.cancellationNote = payload.note?.trim() ?? ''
    db.allocations = db.allocations.filter((row) => row.orderItemId !== item.id)
    const order = requireFound(
      db.orders.find((row) => row.id === item.orderId),
      'La comanda no existe.',
    )
    const remaining = db.items.filter((row) => row.orderId === order.id && row.status !== 'CANCELLED')
    if (remaining.length === 0) {
      order.status = 'CANCELLED'
    }
    const ctx = await pricing()
    recalcSession(order.sessionId, ctx)
    return clone(item)
  },

  async markItemServed(itemId: string): Promise<OrderItem> {
    await wait(80)
    await seedIfNeeded()
    const item = requireFound(
      db.items.find((row) => row.id === itemId),
      'El producto no existe.',
    )
    if (item.status !== 'READY' && item.status !== 'READY_TO_SERVE' && item.status !== 'WAITING_COORDINATION') {
      throw new AppOperationError('El producto todavía no está listo para servir.')
    }
    item.status = 'SERVED'
    item.servedAt = new Date().toISOString()
    return clone(item)
  },

  async moveItem(orderItemId: string, toAccountId: string, quantity?: number): Promise<void> {
    await wait()
    await seedIfNeeded()
    const item = requireFound(
      db.items.find((row) => row.id === orderItemId),
      'El producto no existe.',
    )
    if (item.status === 'CANCELLED') {
      throw new AppOperationError('No se puede mover un producto cancelado.')
    }
    const target = requireFound(
      db.accounts.find((row) => row.id === toAccountId),
      'La cuenta destino no existe.',
    )
    assertAccountOpen(target)
    const current = db.allocations.filter((row) => row.orderItemId === orderItemId)
    if (current.some((row) => {
      const account = db.accounts.find((acc) => acc.id === row.accountId)
      return account?.status === 'PAID'
    })) {
      throw new AppOperationError('No se puede mover un consumo ya pagado.')
    }

    const source = current.find((row) => row.accountId === item.accountId && row.accountId !== target.id)
      ?? current.find((row) => row.accountId !== target.id)

    if (!source) {
      if (current.length === 0) {
        db.allocations.push({
          id: createId('alc'),
          accountId: target.id,
          orderItemId: item.id,
          quantity: quantity ?? item.quantity,
          amount: money(item.unitPrice * (quantity ?? item.quantity)),
        })
      }
      item.accountId = target.id
      const order = requireFound(
        db.orders.find((row) => row.id === item.orderId),
        'La comanda no existe.',
      )
      const ctx = await pricing()
      recalcSession(order.sessionId, ctx)
      return
    }

    const maxQty = Math.max(1, Math.round(source.quantity))
    const moveQty = Math.min(Math.max(1, Math.round(quantity ?? maxQty)), maxQty)
    const unitAmount = source.quantity > 0 ? source.amount / source.quantity : item.unitPrice
    const moveAmount = money(unitAmount * moveQty)

    if (moveQty >= maxQty) {
      source.accountId = target.id
    } else {
      source.quantity = maxQty - moveQty
      source.amount = money(source.amount - moveAmount)
      const destination = current.find((row) => row.accountId === target.id)
      if (destination) {
        destination.quantity += moveQty
        destination.amount = money(destination.amount + moveAmount)
      } else {
        db.allocations.push({
          id: createId('alc'),
          accountId: target.id,
          orderItemId: item.id,
          quantity: moveQty,
          amount: moveAmount,
        })
      }
    }

    const remaining = db.allocations.filter((row) => row.orderItemId === item.id && row.quantity > 0)
    const stillOnOriginal = remaining.find((row) => row.accountId === item.accountId)
    if (!stillOnOriginal) {
      item.accountId = remaining.sort((left, right) => right.quantity - left.quantity)[0]?.accountId ?? target.id
    }

    const order = requireFound(
      db.orders.find((row) => row.id === item.orderId),
      'La comanda no existe.',
    )
    const ctx = await pricing()
    recalcSession(order.sessionId, ctx)
  },

  async splitAccount(payload: SplitAccountPayload): Promise<Account[]> {
    await wait()
    await seedIfNeeded()
    const source = requireFound(
      db.accounts.find((row) => row.id === payload.sourceAccountId),
      'La cuenta original no existe.',
    )
    assertAccountOpen(source)
    const session = requireFound(
      db.sessions.find((row) => row.id === source.sessionId && row.status === 'OPEN'),
      'La sesión de mesa no está abierta.',
    )
    const ctx = await pricing()
    recalcAccount(source, ctx)

    if (payload.strategy === 'BY_PRODUCTS') {
      for (const target of payload.targets) {
        let account = target.accountId ? db.accounts.find((row) => row.id === target.accountId) : undefined
        if (!account) {
          account = makeAccount(session, target.name?.trim() || `Cuenta ${db.accounts.filter((row) => row.sessionId === session.id).length + 1}`, target.dinerCount ?? 1, false)
          db.accounts.push(account)
        }
        assertAccountOpen(account)
        for (const piece of target.allocations) {
          const item = requireFound(
            db.items.find((row) => row.id === piece.orderItemId),
            'Uno de los productos ya no está disponible.',
          )
          if (item.status === 'CANCELLED') {
            continue
          }
          const existing = db.allocations.find(
            (row) => row.orderItemId === piece.orderItemId && row.accountId === source.id,
          )
          if (!existing) {
            continue
          }
          const amount = piece.amount ?? existing.amount
          const quantity = piece.quantity ?? existing.quantity
          if (amount >= existing.amount - 0.001) {
            existing.accountId = account.id
            existing.quantity = quantity
            item.accountId = account.id
          } else {
            existing.amount = money(existing.amount - amount)
            existing.quantity = money(existing.quantity - quantity)
            db.allocations.push({
              id: createId('alc'),
              accountId: account.id,
              orderItemId: item.id,
              quantity,
              amount,
            })
          }
        }
      }
    }

    if (payload.strategy === 'BY_AMOUNT') {
      const totalSplit = sumMoney(payload.targets.map((target) => target.amount))
      if (totalSplit <= 0 || totalSplit > source.total + 0.01) {
        throw new AppOperationError('Los montos a dividir no coinciden con el total de la cuenta.')
      }
      const sourceAllocations = db.allocations.filter((row) => row.accountId === source.id)
      const sourceGross = sumMoney(sourceAllocations.map((row) => row.amount)) || 1
      for (const target of payload.targets) {
        const account = makeAccount(session, target.name.trim() || 'Cuenta', target.dinerCount, false)
        db.accounts.push(account)
        const ratio = target.amount / source.total || 0
        for (const allocation of sourceAllocations) {
          const amount = money(allocation.amount * (target.amount / sourceGross))
          const quantity = money(allocation.quantity * ratio)
          if (amount <= 0) {
            continue
          }
          allocation.amount = money(allocation.amount - amount)
          allocation.quantity = money(Math.max(0, allocation.quantity - quantity))
          db.allocations.push({
            id: createId('alc'),
            accountId: account.id,
            orderItemId: allocation.orderItemId,
            quantity,
            amount,
          })
        }
      }
      db.allocations = db.allocations.filter((row) => row.amount > 0)
    }

    if (payload.strategy === 'EQUAL_PARTS') {
      if (payload.parts < 2) {
        throw new SettingsValidationError({ parts: 'Divide al menos en 2 partes.' })
      }
      const sourceAllocations = db.allocations.filter((row) => row.accountId === source.id)
      const created: Account[] = []
      for (let index = 1; index < payload.parts; index += 1) {
        const account = makeAccount(session, `Cuenta ${index + 1}`, Math.max(1, Math.round(source.dinerCount / payload.parts)), false)
        db.accounts.push(account)
        created.push(account)
      }
      for (const allocation of sourceAllocations) {
        const shareAmount = money(allocation.amount / payload.parts)
        const shareQty = money(allocation.quantity / payload.parts)
        allocation.amount = shareAmount
        allocation.quantity = shareQty
        for (const account of created) {
          db.allocations.push({
            id: createId('alc'),
            accountId: account.id,
            orderItemId: allocation.orderItemId,
            quantity: shareQty,
            amount: shareAmount,
          })
        }
      }
    }

    recalcSession(session.id, ctx)
    return clone(db.accounts.filter((account) => account.sessionId === session.id))
  },

  async discardAccount(accountId: string): Promise<Account> {
    await wait()
    await seedIfNeeded()
    const account = requireFound(
      db.accounts.find((row) => row.id === accountId),
      'La cuenta no existe.',
    )
    if (account.isGeneral) {
      throw new AppOperationError('La cuenta general no se puede descartar.')
    }
    if (account.status === 'PAID' || db.payments.some((payment) => payment.accountId === account.id)) {
      throw new AppOperationError('No se puede descartar una cuenta que ya tiene pagos.')
    }
    const destination = requireFound(
      db.accounts.find((row) => row.sessionId === account.sessionId && row.isGeneral),
      'No existe una cuenta general para recuperar los productos.',
    )

    for (const allocation of db.allocations.filter((row) => row.accountId === account.id)) {
      const existing = db.allocations.find(
        (row) => row.accountId === destination.id && row.orderItemId === allocation.orderItemId,
      )
      if (existing) {
        existing.quantity = money(existing.quantity + allocation.quantity)
        existing.amount = money(existing.amount + allocation.amount)
      } else {
        allocation.accountId = destination.id
      }
    }
    db.allocations = db.allocations.filter(
      (row, index, rows) => row.accountId !== account.id && rows.indexOf(row) === index,
    )
    db.accounts = db.accounts.filter((row) => row.id !== account.id)

    const ctx = await pricing()
    recalcSession(account.sessionId, ctx)
    return clone(destination)
  },

  async generatePreBill(accountId: string): Promise<PreBill> {
    await wait()
    await seedIfNeeded()
    const account = requireFound(
      db.accounts.find((row) => row.id === accountId),
      'La cuenta no existe.',
    )
    const session = requireFound(
      db.sessions.find((row) => row.id === account.sessionId),
      'La sesión no existe.',
    )
    const ctx = await pricing()
    recalcAccount(account, ctx)
    db.billRequestedSessionIds.add(session.id)
    const table = await mapTable(session.tableId)
    const allocations = db.allocations.filter((row) => row.accountId === account.id)
    return {
      accountId: account.id,
      accountName: account.name,
      tableCode: table.code,
      dinerCount: account.dinerCount,
      items: allocations.map((allocation) => {
        const item = db.items.find((row) => row.id === allocation.orderItemId)
        return {
          orderItemId: allocation.orderItemId,
          name: item?.productName ?? 'Producto',
          quantity: allocation.quantity,
          unitPrice: item ? money(item.lineTotal / Math.max(1, item.quantity)) : 0,
          lineTotal: allocation.amount,
          modifiers: item?.modifiers.map((modifier) => modifier.optionName) ?? [],
        }
      }),
      subtotal: account.subtotal,
      taxPercent: ctx.taxPercent,
      taxAmount: account.taxAmount,
      includeTaxInPrices: ctx.includeTaxInPrices,
      serviceChargePercent: ctx.serviceChargePercent,
      serviceCharge: account.serviceCharge,
      total: account.total,
      paidAmount: account.paidAmount,
      pendingBalance: account.pendingBalance,
      generatedAt: new Date().toISOString(),
    }
  },

  async registerPayments(payload: RegisterPaymentsPayload): Promise<Payment[]> {
    await wait()
    await seedIfNeeded()
    if (payload.idempotencyKey && db.paymentOps[payload.idempotencyKey]) {
      return clone(db.paymentOps[payload.idempotencyKey] ?? [])
    }
    const account = requireFound(
      db.accounts.find((row) => row.id === payload.accountId),
      'La cuenta no existe.',
    )
    assertAccountOpen(account)
    if (payload.lines.length === 0) {
      throw new AppOperationError('Agrega al menos un método de pago.')
    }
    const methods = await this.listPaymentMethods()
    const ctx = await pricing()
    recalcAccount(account, ctx)
    const created: Payment[] = []
    const remaining = account.pendingBalance
    let applied = 0

    for (const line of payload.lines) {
      const method = requireFound(
        methods.find((row) => row.id === line.paymentMethodId),
        'Uno de los métodos de pago no está disponible.',
      )
      if (line.amount <= 0) {
        throw new AppOperationError('Cada pago debe ser mayor a 0.')
      }
      if (method.requiresReference && !line.reference?.trim()) {
        throw new SettingsValidationError({ reference: `Ingresa la referencia de ${method.name}.` })
      }
      const amount = money(line.amount)
      applied = money(applied + amount)
      if (applied - remaining > 0.01) {
        throw new AppOperationError('El pago supera el saldo pendiente de la cuenta.')
      }
      let received = method.allowsChange ? money(line.receivedAmount ?? amount) : amount
      let change = 0
      if (method.allowsChange) {
        if (received < amount) {
          throw new AppOperationError('El monto recibido no cubre el pago aplicado.')
        }
        change = money(Math.max(0, received - amount))
      } else {
        received = amount
      }
      const payment: Payment = {
        id: createId('pay'),
        accountId: account.id,
        paymentMethodId: method.id,
        paymentMethodName: method.name,
        amount,
        receivedAmount: received,
        changeAmount: change,
        reference: line.reference?.trim() || null,
        userName: 'Administrador Sistema',
        createdAt: new Date().toISOString(),
      }
      db.payments.push(payment)
      created.push(payment)
    }

    recalcSession(account.sessionId, ctx)
    db.billRequestedSessionIds.add(account.sessionId)
    if (payload.idempotencyKey) {
      db.paymentOps[payload.idempotencyKey] = clone(created)
    }
    return clone(created)
  },

  async closeTable(tableId: string): Promise<CloseTableResult> {
    await wait()
    await seedIfNeeded()
    const session = requireFound(openSessionFor(tableId), 'La mesa no tiene una sesión abierta.')
    if (getDraft(session.id) && db.items.some((item) => item.orderId === getDraft(session.id)?.id)) {
      throw new AppOperationError('Hay un pedido en borrador. Envíalo o elimínalo antes de cerrar la mesa.')
    }
    const ctx = await pricing()
    recalcSession(session.id, ctx)
    const blocking = db.accounts.filter(
      (account) =>
        account.sessionId === session.id &&
        account.status !== 'CANCELLED' &&
        account.pendingBalance > 0,
    )
    if (blocking.length > 0) {
      throw new AppOperationError('No se puede liberar la mesa mientras existan cuentas abiertas o con saldo.')
    }
    for (const account of db.accounts.filter((row) => row.sessionId === session.id && row.status === 'OPEN')) {
      account.status = 'PAID'
    }
    const draft = getDraft(session.id)
    if (draft) {
      db.items = db.items.filter((item) => item.orderId !== draft.id)
      db.orders = db.orders.filter((order) => order.id !== draft.id)
    }
    session.status = 'CLOSED'
    session.closedAt = new Date().toISOString()
    db.billRequestedSessionIds.delete(session.id)
    const table = await mapTable(tableId)
    return { session: clone(session), table }
  },

  async updateServiceMode(sessionId: string, serviceMode: TableSession['serviceMode']): Promise<TableSession> {
    await wait()
    await seedIfNeeded()
    const session = requireFound(
      db.sessions.find((item) => item.id === sessionId && item.status === 'OPEN'),
      'La sesión de mesa no está abierta.',
    )
    session.serviceMode = serviceMode
    return clone(session)
  },
}

export function resetTablesMocks() {
  db = emptyDb()
}
