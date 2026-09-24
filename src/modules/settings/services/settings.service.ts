import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { settingsMockRepository } from '@/modules/settings/services/settings.mocks'
import type { ApiResponse } from '@/types/api.types'
import type { PaginatedResult } from '@/types/pagination.types'
import {
  DISH_ALLERGENS,
  DISH_CATEGORIES,
  DISH_MODIFIERS,
  type Branch,
  type BranchPayload,
  type ChecklistItem,
  type Dish,
  type DishAllergen,
  type DishCategory,
  type DishDetail,
  type DishModifier,
  type DishPayload,
  type DishRecipeItem,
  type FloorTable,
  type FloorTablePayload,
  type GeneralSettings,
  type KitchenArea,
  type KitchenAreaColor,
  type KitchenAreaPayload,
  type OrderStatus,
  type OrderStatusPayload,
  type PaymentMethod,
  type PaymentMethodPayload,
  type Reason,
  type ReasonKind,
  type ReasonPayload,
  type RestaurantSettings,
  type RestaurantSettingsPayload,
  type SettingsListParams,
  type Supply,
  type SupplyPayload,
  type TaxSettings,
  type Warehouse,
  type WarehousePayload,
  type WeeklySchedule,
  type Zone,
  type ZonePayload,
  type StaffPermission,
  type StaffRole,
  type StaffRolePayload,
  type StaffUser,
  type StaffUserPayload,
} from '@/modules/settings/types/settings.types'
import { ROUTES } from '@/constants/routes'

/**
 * Settings service.
 *
 * While `VITE_USE_MOCKS` is true (default), every operation hits an in-memory
 * repository that persists for the browser session. Switching to Laravel only
 * requires `VITE_USE_MOCKS=false` plus confirming the contracts in
 * `docs/backend-settings-contract.md` — screens do not import the mock.
 */
async function getJson<T>(url: string, params?: SettingsListParams): Promise<T> {
  const { data } = await httpClient.get<ApiResponse<T>>(url, { params })
  return data.data
}

async function sendJson<T>(method: 'post' | 'put' | 'patch', url: string, body?: unknown): Promise<T> {
  const { data } = await httpClient.request<ApiResponse<T>>({ method, url, data: body })
  return data.data
}

async function sendDelete(url: string): Promise<void> {
  await httpClient.delete(url)
}

function withId(base: string, id: string): string {
  return `${base}/${id}`
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function asRecordList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(asRecord) : []
}

function pickString(dto: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = dto[key]
    if (typeof value === 'string' && value.length > 0) return value
    if (typeof value === 'number') return String(value)
  }
  return ''
}

function pickNumber(dto: Record<string, unknown>, fallback: number, ...keys: string[]): number {
  for (const key of keys) {
    const value = dto[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value)
  }
  return fallback
}

function pickBool(dto: Record<string, unknown>, fallback: boolean, ...keys: string[]): boolean {
  for (const key of keys) {
    const value = dto[key]
    if (typeof value === 'boolean') return value
    if (value === 1 || value === '1') return true
    if (value === 0 || value === '0') return false
  }
  return fallback
}

function mapZone(dto: unknown): Zone {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    description: pickString(row, 'description'),
    isActive: pickBool(row, true, 'is_active', 'isActive'),
  }
}

function zoneToDto(payload: ZonePayload) {
  return {
    name: payload.name,
    description: payload.description,
    is_active: payload.isActive,
  }
}

function mapFloorTable(dto: unknown): FloorTable {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    zoneId: pickString(row, 'zone_id', 'zoneId'),
    seats: pickNumber(row, 1, 'seats'),
    shape: row.shape === 'round' ? 'round' : 'square',
    posX: pickNumber(row, 1, 'pos_x', 'posX'),
    posY: pickNumber(row, 1, 'pos_y', 'posY'),
    isActive: pickBool(row, true, 'is_active', 'isActive'),
  }
}

function tableToDto(payload: FloorTablePayload) {
  return {
    name: payload.name,
    zone_id: payload.zoneId,
    seats: payload.seats,
    shape: payload.shape,
    pos_x: payload.posX,
    pos_y: payload.posY,
    is_active: payload.isActive,
  }
}

function mapPaginated<T>(data: unknown, mapItem: (row: unknown) => T): PaginatedResult<T> {
  const row = asRecord(data)
  const meta = asRecord(row.meta)
  const rawItems = Array.isArray(data) ? data : (row.items ?? row.data)
  const items = (Array.isArray(rawItems) ? rawItems : []).map(mapItem)
  const total = pickNumber(row, pickNumber(meta, items.length, 'total'), 'total')
  const page = pickNumber(row, pickNumber(meta, 1, 'current_page'), 'page')
  const pageSize = pickNumber(row, pickNumber(meta, items.length || 10, 'per_page'), 'page_size', 'pageSize')
  const totalPages = pickNumber(
    row,
    pickNumber(meta, Math.max(1, Math.ceil(total / (pageSize || 1))), 'last_page'),
    'total_pages',
    'totalPages',
  )
  return { items, total, page, pageSize, totalPages }
}

function mapStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function mapRecipeItem(dto: unknown): DishRecipeItem {
  const row = asRecord(dto)
  const supplyId = pickString(row, 'supply_id', 'supplyId')
  return {
    id: pickString(row, 'id') || `ri-${supplyId}`,
    supplyId,
    quantity: pickNumber(row, 0, 'quantity'),
  }
}

function mapDish(dto: unknown): DishDetail {
  const row = asRecord(dto)
  const category = pickString(row, 'category')
  const recipeItems = asRecordList(row.recipe_items ?? row.recipeItems)
    .map(mapRecipeItem)
    .filter((item) => item.supplyId)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    slug: pickString(row, 'slug'),
    category: (DISH_CATEGORIES as readonly string[]).includes(category) ? (category as DishCategory) : DISH_CATEGORIES[0],
    kitchenAreaId: pickString(row, 'kitchen_area_id', 'kitchenAreaId'),
    serviceCourse: (pickString(row, 'service_course', 'serviceCourse') || 'OTHER') as Dish['serviceCourse'],
    salePrice: pickNumber(row, 0, 'sale_price', 'salePrice'),
    cost: pickNumber(row, 0, 'cost'),
    timeMinutes: pickNumber(row, 0, 'time_minutes', 'timeMinutes'),
    sku: pickString(row, 'sku'),
    description: pickString(row, 'description'),
    modifiers: mapStringArray(row.modifiers).filter((item): item is DishModifier =>
      (DISH_MODIFIERS as readonly string[]).includes(item),
    ),
    allergens: mapStringArray(row.allergens).filter((item): item is DishAllergen =>
      (DISH_ALLERGENS as readonly string[]).includes(item),
    ),
    recipeItemCount: pickNumber(row, recipeItems.length, 'recipe_item_count', 'recipeItemCount'),
    recipeItems,
  }
}

function dishToDto(payload: DishPayload) {
  return {
    name: payload.name,
    slug: payload.slug,
    category: payload.category,
    kitchen_area_id: payload.kitchenAreaId,
    service_course: payload.serviceCourse,
    sale_price: payload.salePrice,
    cost: payload.cost,
    time_minutes: payload.timeMinutes,
    description: payload.description,
    modifiers: payload.modifiers,
    allergens: payload.allergens,
    recipe_items: (payload.recipeItems ?? []).map((item) => ({
      supply_id: item.supplyId,
      quantity: item.quantity,
    })),
  }
}

const KITCHEN_COLORS: KitchenAreaColor[] = ['red', 'blue', 'green', 'orange', 'purple', 'amber']

function mapKitchenArea(dto: unknown): KitchenArea {
  const row = asRecord(dto)
  const color = pickString(row, 'color')
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    slug: pickString(row, 'slug'),
    description: pickString(row, 'description'),
    icon: pickString(row, 'icon') || 'utensils',
    color: KITCHEN_COLORS.includes(color as KitchenAreaColor) ? (color as KitchenAreaColor) : 'red',
    sortOrder: pickNumber(row, 0, 'sort_order', 'sortOrder'),
    isActive: row.is_active === false || row.isActive === false ? false : true,
    targetTimeMinutes: pickNumber(row, 15, 'target_time_minutes', 'targetTimeMinutes'),
    warningPercent: pickNumber(row, 70, 'warning_percent', 'warningPercent'),
    delayPercent: pickNumber(row, 100, 'delay_percent', 'delayPercent'),
  }
}

function kitchenAreaToDto(payload: KitchenAreaPayload) {
  return {
    name: payload.name,
    slug: payload.slug,
    description: payload.description,
    icon: payload.icon,
    color: payload.color,
    sort_order: payload.sortOrder,
    is_active: payload.isActive,
    target_time_minutes: payload.targetTimeMinutes,
    warning_percent: payload.warningPercent,
    delay_percent: payload.delayPercent,
  }
}

function mapGeneral(dto: unknown): GeneralSettings {
  const row = asRecord(dto)
  const mode = pickString(row, 'default_service_mode', 'defaultServiceMode')
  return {
    systemOnline: row.system_online !== false && row.systemOnline !== false,
    autoPrintKitchenTickets: row.auto_print_kitchen_tickets !== false && row.autoPrintKitchenTickets !== false,
    requireWaiterConfirmation: Boolean(row.require_waiter_confirmation ?? row.requireWaiterConfirmation),
    allowNegativeStock: Boolean(row.allow_negative_stock ?? row.allowNegativeStock),
    defaultPrepTimeMinutes: pickNumber(row, 15, 'default_prep_time_minutes', 'defaultPrepTimeMinutes'),
    defaultServiceMode: mode === 'AS_READY' ? 'AS_READY' : 'COORDINATED',
    allowChangeServiceModeOnOpen: row.allow_change_service_mode_on_open !== false && row.allowChangeServiceModeOnOpen !== false,
    semaphoreWarningPercent: pickNumber(row, 70, 'semaphore_warning_percent', 'semaphoreWarningPercent'),
    semaphoreDelayPercent: pickNumber(row, 100, 'semaphore_delay_percent', 'semaphoreDelayPercent'),
    coordinationToleranceMinutes: pickNumber(row, 5, 'coordination_tolerance_minutes', 'coordinationToleranceMinutes'),
  }
}

function generalToDto(payload: GeneralSettings) {
  return {
    system_online: payload.systemOnline,
    auto_print_kitchen_tickets: payload.autoPrintKitchenTickets,
    require_waiter_confirmation: payload.requireWaiterConfirmation,
    allow_negative_stock: payload.allowNegativeStock,
    default_prep_time_minutes: payload.defaultPrepTimeMinutes,
    default_service_mode: payload.defaultServiceMode,
    allow_change_service_mode_on_open: payload.allowChangeServiceModeOnOpen,
    semaphore_warning_percent: payload.semaphoreWarningPercent,
    semaphore_delay_percent: payload.semaphoreDelayPercent,
    coordination_tolerance_minutes: payload.coordinationToleranceMinutes,
  }
}

function mapSupply(dto: unknown): Supply {
  const row = asRecord(dto)
  const unit = pickString(row, 'unit')
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
    category: pickString(row, 'category') as Supply['category'],
    unit: unit === 'L' || unit === 'und' ? unit : 'kg',
    currentStock: pickNumber(row, 0, 'current_stock', 'currentStock'),
    minStock: pickNumber(row, 0, 'min_stock', 'minStock'),
    avgCost: pickNumber(row, 0, 'avg_cost', 'avgCost'),
    warehouseId: pickString(row, 'warehouse_id', 'warehouseId'),
  }
}

function supplyToDto(payload: SupplyPayload) {
  return {
    name: payload.name,
    category: payload.category,
    unit: payload.unit,
    current_stock: payload.currentStock,
    min_stock: payload.minStock,
    avg_cost: payload.avgCost,
    warehouse_id: payload.warehouseId,
  }
}

function mapPaymentMethod(dto: unknown): PaymentMethod {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
    description: pickString(row, 'description'),
    requiresReference: pickBool(row, false, 'requires_reference', 'requiresReference'),
    allowsChange: pickBool(row, false, 'allows_change', 'allowsChange'),
    isActive: pickBool(row, true, 'is_active', 'isActive'),
  }
}

function paymentToDto(payload: PaymentMethodPayload) {
  return {
    name: payload.name,
    description: payload.description,
    requires_reference: payload.requiresReference,
    allows_change: payload.allowsChange,
    is_active: payload.isActive,
  }
}

function mapReason(dto: unknown): Reason {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    kind: pickString(row, 'kind') === 'waste' ? 'waste' : 'cancellation',
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
    description: pickString(row, 'description'),
    requiresNote: pickBool(row, false, 'requires_note', 'requiresNote'),
    isActive: pickBool(row, true, 'is_active', 'isActive'),
  }
}

function reasonToDto(payload: ReasonPayload) {
  return {
    kind: payload.kind,
    name: payload.name,
    description: payload.description,
    requires_note: payload.requiresNote,
    is_active: payload.isActive,
  }
}

function mapTaxes(dto: unknown): TaxSettings {
  const row = asRecord(dto)
  return {
    igvPercent: pickNumber(row, 18, 'igv_percent', 'igvPercent'),
    includeTaxInPrices: pickBool(row, true, 'include_tax_in_prices', 'includeTaxInPrices'),
    invoicePrefix: pickString(row, 'invoice_prefix', 'invoicePrefix') || 'B001',
  }
}

function taxesToDto(payload: TaxSettings) {
  return {
    igv_percent: payload.igvPercent,
    include_tax_in_prices: payload.includeTaxInPrices,
    invoice_prefix: payload.invoicePrefix,
  }
}

function mapStaffRoleRef(dto: unknown): StaffUser['roles'][number] {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
  }
}

function mapStaffUser(dto: unknown): StaffUser {
  const row = asRecord(dto)
  const roles = (Array.isArray(row.roles) ? row.roles : []).map(mapStaffRoleRef)
  const roleIds = (Array.isArray(row.role_ids) ? row.role_ids : Array.isArray(row.roleIds) ? row.roleIds : roles.map((item) => item.id)).map(
    (item) => String(item),
  )
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    email: pickString(row, 'email'),
    isActive: pickBool(row, true, 'is_active', 'isActive'),
    roles,
    roleIds,
  }
}

function staffUserToDto(payload: StaffUserPayload) {
  return {
    name: payload.name,
    email: payload.email,
    ...(payload.password ? { password: payload.password } : {}),
    is_active: payload.isActive,
    role_ids: payload.roleIds,
  }
}

function mapStaffRole(dto: unknown): StaffRole {
  const row = asRecord(dto)
  const permissionIds = (Array.isArray(row.permission_ids) ? row.permission_ids : Array.isArray(row.permissionIds) ? row.permissionIds : []).map(
    (item) => String(item),
  )
  return {
    id: pickString(row, 'id'),
    code: pickString(row, 'code'),
    name: pickString(row, 'name'),
    slug: pickString(row, 'slug'),
    description: pickString(row, 'description'),
    isSystem: pickBool(row, false, 'is_system', 'isSystem'),
    userCount: pickNumber(row, 0, 'user_count', 'userCount'),
    permissionIds,
  }
}

function staffRoleToDto(payload: StaffRolePayload) {
  return {
    name: payload.name,
    description: payload.description,
    permission_ids: payload.permissionIds,
  }
}

function mapStaffPermission(dto: unknown): StaffPermission {
  const row = asRecord(dto)
  const roleIds = (Array.isArray(row.role_ids) ? row.role_ids : Array.isArray(row.roleIds) ? row.roleIds : []).map((item) => String(item))
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    slug: pickString(row, 'slug'),
    group: pickString(row, 'group'),
    description: pickString(row, 'description'),
    roleIds,
  }
}

function mapWarehouse(dto: unknown): Warehouse {
  const row = asRecord(dto)
  const type = pickString(row, 'type')
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    description: pickString(row, 'description'),
    type: type === 'COCINA' || type === 'BAR' ? type : 'GENERAL',
    itemCount: pickNumber(row, 0, 'item_count', 'itemCount'),
  }
}

export function mapRestaurant(dto: unknown): RestaurantSettings {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    commercialName: pickString(row, 'commercial_name', 'commercialName'),
    legalName: pickString(row, 'legal_name', 'legalName'),
    taxId: pickString(row, 'tax_id', 'taxId'),
    phone: pickString(row, 'phone'),
    email: pickString(row, 'email'),
    address: pickString(row, 'address'),
    currency: pickString(row, 'currency') || 'PEN',
    currencySymbol: pickString(row, 'currency_symbol', 'currencySymbol') || 'S/',
    timezone: pickString(row, 'timezone') || 'America/Lima',
    serviceChargePercent: pickNumber(row, 0, 'service_charge_percent', 'serviceChargePercent'),
    applyServiceChargeToAllAccounts: pickBool(
      row,
      false,
      'apply_service_charge_to_all_accounts',
      'applyServiceChargeToAllAccounts',
    ),
  }
}

function restaurantToDto(payload: RestaurantSettingsPayload) {
  return {
    commercial_name: payload.commercialName,
    legal_name: payload.legalName,
    tax_id: payload.taxId,
    phone: payload.phone,
    email: payload.email,
    address: payload.address,
    currency: payload.currency,
    currency_symbol: payload.currencySymbol,
    timezone: payload.timezone,
    service_charge_percent: payload.serviceChargePercent,
    apply_service_charge_to_all_accounts: payload.applyServiceChargeToAllAccounts,
  }
}

export function mapBranch(dto: unknown): Branch {
  const row = asRecord(dto)
  return {
    id: pickString(row, 'id'),
    name: pickString(row, 'name'),
    address: pickString(row, 'address'),
    isPrimary: pickBool(row, false, 'is_primary', 'isPrimary'),
    zoneCount: pickNumber(row, 0, 'zone_count', 'zoneCount'),
    warehouseCount: pickNumber(row, 0, 'warehouse_count', 'warehouseCount'),
  }
}

function branchToDto(payload: BranchPayload) {
  return {
    name: payload.name.trim(),
    address: payload.address.trim(),
    is_primary: payload.isPrimary,
  }
}

async function buildChecklist(): Promise<ChecklistItem[]> {
  const [restaurant, branches, zones, tables, areas, dishes, supplies, methods, statuses] = await Promise.all([
    settingsService.getRestaurant(),
    settingsService.listBranches(),
    settingsService.listZones(),
    settingsService.listTables(),
    settingsService.listKitchenAreas(),
    settingsService.listDishes({ page: 1, pageSize: 1 }),
    settingsService.listSupplies({ page: 1, pageSize: 1 }),
    settingsService.listPaymentMethods(),
    settingsService.listOrderStatuses(),
  ])

  return [
    {
      key: 'restaurant',
      label: 'Datos fiscales del restaurante',
      description: 'Nombre comercial, RUC y correo de contacto.',
      complete: Boolean(restaurant.commercialName && restaurant.taxId && restaurant.email),
      route: ROUTES.settingsRestaurant,
    },
    {
      key: 'branches',
      label: 'Al menos una sede',
      description: 'Registra la sucursal principal y sedes adicionales.',
      complete: branches.length > 0,
      route: ROUTES.settingsRestaurant,
    },
    {
      key: 'zones',
      label: 'Ambientes / zonas',
      description: 'Crea al menos un ambiente (salón, terraza) para asignar mesas.',
      complete: zones.length > 0,
      route: ROUTES.settingsTables,
    },
    {
      key: 'tables',
      label: 'Mesas del salón',
      description: 'Registra las mesas que se muestran en el módulo operativo.',
      complete: tables.length > 0,
      route: ROUTES.settingsTables,
    },
    {
      key: 'kitchen',
      label: 'Áreas de cocina / KDS',
      description: 'Estaciones, tiempos objetivo y semáforos de demora.',
      complete: areas.length > 0,
      route: ROUTES.settingsKitchen,
    },
    {
      key: 'dishes',
      label: 'Catálogo de platos',
      description: 'Precios, recetas y alérgenos del menú.',
      complete: dishes.total > 0,
      route: ROUTES.settingsDishes,
    },
    {
      key: 'supplies',
      label: 'Insumos y almacenes',
      description: 'Maestro de insumos con stock mínimo y costo promedio.',
      complete: supplies.total > 0,
      route: ROUTES.settingsSupplies,
    },
    {
      key: 'payments',
      label: 'Métodos de pago activos',
      description: 'Habilita al menos un medio de cobro.',
      complete: methods.some((item) => item.isActive),
      route: ROUTES.settingsPayments,
    },
    {
      key: 'statuses',
      label: 'Flujo de estados de pedido',
      description: 'Ciclo operativo visible en comandas y KDS.',
      complete: statuses.some((item) => item.isVisible),
      route: ROUTES.settingsOrderStatuses,
    },
  ]
}

export const settingsService = {
  getRestaurant: async (): Promise<RestaurantSettings> =>
    env.useMocks ? settingsMockRepository.getRestaurant() : mapRestaurant(await getJson(API_ENDPOINTS.settings.restaurant)),

  updateRestaurant: async (payload: RestaurantSettingsPayload): Promise<RestaurantSettings> =>
    env.useMocks
      ? settingsMockRepository.updateRestaurant(payload)
      : mapRestaurant(await sendJson('put', API_ENDPOINTS.settings.restaurant, restaurantToDto(payload))),

  listBranches: async (): Promise<Branch[]> =>
    env.useMocks
      ? settingsMockRepository.listBranches()
      : asRecordList(await getJson(API_ENDPOINTS.settings.branches)).map(mapBranch),

  createBranch: async (payload: BranchPayload): Promise<Branch> =>
    env.useMocks
      ? settingsMockRepository.createBranch(payload)
      : mapBranch(await sendJson('post', API_ENDPOINTS.settings.branches, branchToDto(payload))),

  updateBranch: async (id: string, payload: BranchPayload): Promise<Branch> =>
    env.useMocks
      ? settingsMockRepository.updateBranch(id, payload)
      : mapBranch(await sendJson('put', withId(API_ENDPOINTS.settings.branches, id), branchToDto(payload))),

  deleteBranch: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteBranch(id)
      : sendDelete(withId(API_ENDPOINTS.settings.branches, id)),

  listKitchenAreas: async (): Promise<KitchenArea[]> =>
    env.useMocks
      ? settingsMockRepository.listKitchenAreas()
      : asRecordList(await getJson(API_ENDPOINTS.settings.kitchenAreas)).map(mapKitchenArea),

  createKitchenArea: async (payload: KitchenAreaPayload): Promise<KitchenArea> =>
    env.useMocks
      ? settingsMockRepository.createKitchenArea(payload)
      : mapKitchenArea(await sendJson('post', API_ENDPOINTS.settings.kitchenAreas, kitchenAreaToDto(payload))),

  updateKitchenArea: async (id: string, payload: KitchenAreaPayload): Promise<KitchenArea> =>
    env.useMocks
      ? settingsMockRepository.updateKitchenArea(id, payload)
      : mapKitchenArea(await sendJson('put', withId(API_ENDPOINTS.settings.kitchenAreas, id), kitchenAreaToDto(payload))),

  deleteKitchenArea: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteKitchenArea(id)
      : sendDelete(withId(API_ENDPOINTS.settings.kitchenAreas, id)),

  listDishes: async (params?: SettingsListParams): Promise<PaginatedResult<Dish>> =>
    env.useMocks
      ? settingsMockRepository.listDishes(params)
      : mapPaginated(await getJson(API_ENDPOINTS.settings.dishes, params), mapDish),

  getDish: (id: string): Promise<DishDetail> => settingsMockRepository.getDish(id),

  createDish: async (payload: DishPayload): Promise<DishDetail> =>
    env.useMocks
      ? settingsMockRepository.createDish(payload)
      : mapDish(await sendJson('post', API_ENDPOINTS.settings.dishes, dishToDto(payload))),

  updateDish: async (id: string, payload: DishPayload): Promise<DishDetail> =>
    env.useMocks
      ? settingsMockRepository.updateDish(id, payload)
      : mapDish(await sendJson('put', withId(API_ENDPOINTS.settings.dishes, id), dishToDto(payload))),

  duplicateDish: async (id: string): Promise<DishDetail> =>
    env.useMocks
      ? settingsMockRepository.duplicateDish(id)
      : mapDish(await sendJson('post', `${withId(API_ENDPOINTS.settings.dishes, id)}/duplicate`)),

  deleteDish: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteDish(id) : sendDelete(withId(API_ENDPOINTS.settings.dishes, id)),

  listWarehouses: async (): Promise<Warehouse[]> =>
    env.useMocks
      ? settingsMockRepository.listWarehouses()
      : asRecordList(await getJson(API_ENDPOINTS.settings.warehouses)).map(mapWarehouse),

  createWarehouse: async (payload: WarehousePayload): Promise<Warehouse> =>
    env.useMocks
      ? settingsMockRepository.createWarehouse(payload)
      : mapWarehouse(await sendJson('post', API_ENDPOINTS.settings.warehouses, payload)),

  updateWarehouse: async (id: string, payload: WarehousePayload): Promise<Warehouse> =>
    env.useMocks
      ? settingsMockRepository.updateWarehouse(id, payload)
      : mapWarehouse(await sendJson('put', withId(API_ENDPOINTS.settings.warehouses, id), payload)),

  deleteWarehouse: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteWarehouse(id)
      : sendDelete(withId(API_ENDPOINTS.settings.warehouses, id)),

  listSupplies: async (params?: SettingsListParams): Promise<PaginatedResult<Supply>> =>
    env.useMocks
      ? settingsMockRepository.listSupplies(params)
      : mapPaginated(await getJson(API_ENDPOINTS.settings.supplies, params), mapSupply),

  createSupply: async (payload: SupplyPayload): Promise<Supply> =>
    env.useMocks
      ? settingsMockRepository.createSupply(payload)
      : mapSupply(await sendJson('post', API_ENDPOINTS.settings.supplies, supplyToDto(payload))),

  updateSupply: async (id: string, payload: SupplyPayload): Promise<Supply> =>
    env.useMocks
      ? settingsMockRepository.updateSupply(id, payload)
      : mapSupply(await sendJson('put', withId(API_ENDPOINTS.settings.supplies, id), supplyToDto(payload))),

  deleteSupply: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteSupply(id)
      : sendDelete(withId(API_ENDPOINTS.settings.supplies, id)),

  listPaymentMethods: async (): Promise<PaymentMethod[]> =>
    env.useMocks
      ? settingsMockRepository.listPaymentMethods()
      : asRecordList(await getJson(API_ENDPOINTS.settings.paymentMethods)).map(mapPaymentMethod),

  createPaymentMethod: async (payload: PaymentMethodPayload): Promise<PaymentMethod> =>
    env.useMocks
      ? settingsMockRepository.createPaymentMethod(payload)
      : mapPaymentMethod(await sendJson('post', API_ENDPOINTS.settings.paymentMethods, paymentToDto(payload))),

  updatePaymentMethod: async (id: string, payload: PaymentMethodPayload): Promise<PaymentMethod> =>
    env.useMocks
      ? settingsMockRepository.updatePaymentMethod(id, payload)
      : mapPaymentMethod(await sendJson('put', withId(API_ENDPOINTS.settings.paymentMethods, id), paymentToDto(payload))),

  deletePaymentMethod: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deletePaymentMethod(id)
      : sendDelete(withId(API_ENDPOINTS.settings.paymentMethods, id)),

  getTaxes: async (): Promise<TaxSettings> =>
    env.useMocks ? settingsMockRepository.getTaxes() : mapTaxes(await getJson(API_ENDPOINTS.settings.taxes)),

  updateTaxes: async (payload: TaxSettings): Promise<TaxSettings> =>
    env.useMocks
      ? settingsMockRepository.updateTaxes(payload)
      : mapTaxes(await sendJson('put', API_ENDPOINTS.settings.taxes, taxesToDto(payload))),

  listReasons: async (kind?: ReasonKind): Promise<Reason[]> =>
    env.useMocks
      ? settingsMockRepository.listReasons(kind)
      : asRecordList(await getJson(API_ENDPOINTS.settings.reasons, kind ? { kind } : undefined)).map(mapReason),

  createReason: async (payload: ReasonPayload): Promise<Reason> =>
    env.useMocks
      ? settingsMockRepository.createReason(payload)
      : mapReason(await sendJson('post', API_ENDPOINTS.settings.reasons, reasonToDto(payload))),

  updateReason: async (id: string, payload: ReasonPayload): Promise<Reason> =>
    env.useMocks
      ? settingsMockRepository.updateReason(id, payload)
      : mapReason(await sendJson('put', withId(API_ENDPOINTS.settings.reasons, id), reasonToDto(payload))),

  deleteReason: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteReason(id)
      : sendDelete(withId(API_ENDPOINTS.settings.reasons, id)),

  listOrderStatuses: (): Promise<OrderStatus[]> =>
    env.useMocks ? settingsMockRepository.listOrderStatuses() : getJson(API_ENDPOINTS.settings.orderStatuses),

  createOrderStatus: (payload: OrderStatusPayload): Promise<OrderStatus> =>
    env.useMocks
      ? settingsMockRepository.createOrderStatus(payload)
      : sendJson('post', API_ENDPOINTS.settings.orderStatuses, payload),

  updateOrderStatus: (id: string, payload: OrderStatusPayload): Promise<OrderStatus> =>
    env.useMocks
      ? settingsMockRepository.updateOrderStatus(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.orderStatuses, id), payload),

  deleteOrderStatus: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteOrderStatus(id)
      : sendDelete(withId(API_ENDPOINTS.settings.orderStatuses, id)),

  reorderOrderStatuses: (ids: string[]): Promise<OrderStatus[]> =>
    env.useMocks
      ? settingsMockRepository.reorderOrderStatuses(ids)
      : sendJson('patch', `${API_ENDPOINTS.settings.orderStatuses}/reorder`, { ids }),

  getGeneral: async (): Promise<GeneralSettings> =>
    env.useMocks ? settingsMockRepository.getGeneral() : mapGeneral(await getJson(API_ENDPOINTS.settings.general)),

  updateGeneral: async (payload: GeneralSettings): Promise<GeneralSettings> =>
    env.useMocks
      ? settingsMockRepository.updateGeneral(payload)
      : mapGeneral(await sendJson('put', API_ENDPOINTS.settings.general, generalToDto(payload))),

  getChecklist: (): Promise<ChecklistItem[]> => (env.useMocks ? buildChecklist() : getJson(API_ENDPOINTS.settings.checklist)),

  listZones: async (): Promise<Zone[]> =>
    env.useMocks ? settingsMockRepository.listZones() : asRecordList(await getJson(API_ENDPOINTS.settings.zones)).map(mapZone),

  createZone: async (payload: ZonePayload): Promise<Zone> =>
    env.useMocks
      ? settingsMockRepository.createZone(payload)
      : mapZone(await sendJson('post', API_ENDPOINTS.settings.zones, zoneToDto(payload))),

  updateZone: async (id: string, payload: ZonePayload): Promise<Zone> =>
    env.useMocks
      ? settingsMockRepository.updateZone(id, payload)
      : mapZone(await sendJson('put', withId(API_ENDPOINTS.settings.zones, id), zoneToDto(payload))),

  deleteZone: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteZone(id) : sendDelete(withId(API_ENDPOINTS.settings.zones, id)),

  listTables: async (): Promise<FloorTable[]> =>
    env.useMocks
      ? settingsMockRepository.listTables()
      : asRecordList(await getJson(API_ENDPOINTS.settings.tables)).map(mapFloorTable),

  createTable: async (payload: FloorTablePayload): Promise<FloorTable> =>
    env.useMocks
      ? settingsMockRepository.createTable(payload)
      : mapFloorTable(await sendJson('post', API_ENDPOINTS.settings.tables, tableToDto(payload))),

  updateTable: async (id: string, payload: FloorTablePayload): Promise<FloorTable> =>
    env.useMocks
      ? settingsMockRepository.updateTable(id, payload)
      : mapFloorTable(await sendJson('put', withId(API_ENDPOINTS.settings.tables, id), tableToDto(payload))),

  deleteTable: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteTable(id) : sendDelete(withId(API_ENDPOINTS.settings.tables, id)),

  getSchedule: (): Promise<WeeklySchedule> =>
    env.useMocks ? settingsMockRepository.getSchedule() : getJson(API_ENDPOINTS.settings.schedule),

  updateSchedule: (payload: WeeklySchedule): Promise<WeeklySchedule> =>
    env.useMocks
      ? settingsMockRepository.updateSchedule(payload)
      : sendJson('put', API_ENDPOINTS.settings.schedule, payload),

  listUsers: async (params?: SettingsListParams): Promise<PaginatedResult<StaffUser>> =>
    env.useMocks
      ? settingsMockRepository.listUsers(params)
      : mapPaginated(await getJson(API_ENDPOINTS.settings.users, params), mapStaffUser),

  createUser: async (payload: StaffUserPayload): Promise<StaffUser> =>
    env.useMocks
      ? settingsMockRepository.createUser(payload)
      : mapStaffUser(await sendJson('post', API_ENDPOINTS.settings.users, staffUserToDto(payload))),

  updateUser: async (id: string, payload: StaffUserPayload): Promise<StaffUser> =>
    env.useMocks
      ? settingsMockRepository.updateUser(id, payload)
      : mapStaffUser(await sendJson('put', withId(API_ENDPOINTS.settings.users, id), staffUserToDto(payload))),

  deleteUser: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteUser(id) : sendDelete(withId(API_ENDPOINTS.settings.users, id)),

  listRoles: async (): Promise<StaffRole[]> =>
    env.useMocks
      ? settingsMockRepository.listRoles()
      : asRecordList(await getJson(API_ENDPOINTS.settings.roles)).map(mapStaffRole),

  createRole: async (payload: StaffRolePayload): Promise<StaffRole> =>
    env.useMocks
      ? settingsMockRepository.createRole(payload)
      : mapStaffRole(await sendJson('post', API_ENDPOINTS.settings.roles, staffRoleToDto(payload))),

  updateRole: async (id: string, payload: StaffRolePayload): Promise<StaffRole> =>
    env.useMocks
      ? settingsMockRepository.updateRole(id, payload)
      : mapStaffRole(await sendJson('put', withId(API_ENDPOINTS.settings.roles, id), staffRoleToDto(payload))),

  deleteRole: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteRole(id) : sendDelete(withId(API_ENDPOINTS.settings.roles, id)),

  listPermissions: async (): Promise<StaffPermission[]> =>
    env.useMocks
      ? settingsMockRepository.listPermissions()
      : asRecordList(await getJson(API_ENDPOINTS.settings.permissions)).map(mapStaffPermission),
}
