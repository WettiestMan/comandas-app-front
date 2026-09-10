import { env } from '@/config/env'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { settingsMockRepository } from '@/modules/settings/services/settings.mocks'
import type { ApiResponse } from '@/types/api.types'
import type { PaginatedResult } from '@/types/pagination.types'
import type {
  Branch,
  BranchPayload,
  ChecklistItem,
  Dish,
  DishPayload,
  FloorTable,
  FloorTablePayload,
  GeneralSettings,
  KitchenArea,
  KitchenAreaPayload,
  OrderStatus,
  OrderStatusPayload,
  PaymentMethod,
  PaymentMethodPayload,
  Reason,
  ReasonKind,
  ReasonPayload,
  RestaurantSettings,
  RestaurantSettingsPayload,
  SettingsListParams,
  Supply,
  SupplyPayload,
  TaxSettings,
  Warehouse,
  WarehousePayload,
  WeeklySchedule,
  Zone,
  ZonePayload,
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

async function buildChecklist(): Promise<ChecklistItem[]> {
  const [restaurant, branches, areas, dishes, supplies, methods, statuses, zones] = await Promise.all([
    settingsService.getRestaurant(),
    settingsService.listBranches(),
    settingsService.listKitchenAreas(),
    settingsService.listDishes({ page: 1, pageSize: 1 }),
    settingsService.listSupplies({ page: 1, pageSize: 1 }),
    settingsService.listPaymentMethods(),
    settingsService.listOrderStatuses(),
    settingsService.listZones(),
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
      key: 'spaces',
      label: 'Ambientes y mesas',
      description: 'Define zonas del salón y ubica mesas en el mapa.',
      complete: zones.length > 0,
      route: ROUTES.settingsSpaces,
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
  getRestaurant: (): Promise<RestaurantSettings> =>
    env.useMocks ? settingsMockRepository.getRestaurant() : getJson(API_ENDPOINTS.settings.restaurant),

  updateRestaurant: (payload: RestaurantSettingsPayload): Promise<RestaurantSettings> =>
    env.useMocks
      ? settingsMockRepository.updateRestaurant(payload)
      : sendJson('put', API_ENDPOINTS.settings.restaurant, payload),

  listBranches: (): Promise<Branch[]> =>
    env.useMocks ? settingsMockRepository.listBranches() : getJson(API_ENDPOINTS.settings.branches),

  createBranch: (payload: BranchPayload): Promise<Branch> =>
    env.useMocks
      ? settingsMockRepository.createBranch(payload)
      : sendJson('post', API_ENDPOINTS.settings.branches, payload),

  updateBranch: (id: string, payload: BranchPayload): Promise<Branch> =>
    env.useMocks
      ? settingsMockRepository.updateBranch(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.branches, id), payload),

  deleteBranch: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteBranch(id)
      : sendDelete(withId(API_ENDPOINTS.settings.branches, id)),

  listKitchenAreas: (): Promise<KitchenArea[]> =>
    env.useMocks ? settingsMockRepository.listKitchenAreas() : getJson(API_ENDPOINTS.settings.kitchenAreas),

  createKitchenArea: (payload: KitchenAreaPayload): Promise<KitchenArea> =>
    env.useMocks
      ? settingsMockRepository.createKitchenArea(payload)
      : sendJson('post', API_ENDPOINTS.settings.kitchenAreas, payload),

  updateKitchenArea: (id: string, payload: KitchenAreaPayload): Promise<KitchenArea> =>
    env.useMocks
      ? settingsMockRepository.updateKitchenArea(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.kitchenAreas, id), payload),

  deleteKitchenArea: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteKitchenArea(id)
      : sendDelete(withId(API_ENDPOINTS.settings.kitchenAreas, id)),

  listDishes: (params?: SettingsListParams): Promise<PaginatedResult<Dish>> =>
    env.useMocks ? settingsMockRepository.listDishes(params) : getJson(API_ENDPOINTS.settings.dishes, params),

  createDish: (payload: DishPayload): Promise<Dish> =>
    env.useMocks
      ? settingsMockRepository.createDish(payload)
      : sendJson('post', API_ENDPOINTS.settings.dishes, payload),

  updateDish: (id: string, payload: DishPayload): Promise<Dish> =>
    env.useMocks
      ? settingsMockRepository.updateDish(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.dishes, id), payload),

  duplicateDish: (id: string): Promise<Dish> =>
    env.useMocks
      ? settingsMockRepository.duplicateDish(id)
      : sendJson('post', `${withId(API_ENDPOINTS.settings.dishes, id)}/duplicate`),

  deleteDish: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteDish(id) : sendDelete(withId(API_ENDPOINTS.settings.dishes, id)),

  listWarehouses: (): Promise<Warehouse[]> =>
    env.useMocks ? settingsMockRepository.listWarehouses() : getJson(API_ENDPOINTS.settings.warehouses),

  createWarehouse: (payload: WarehousePayload): Promise<Warehouse> =>
    env.useMocks
      ? settingsMockRepository.createWarehouse(payload)
      : sendJson('post', API_ENDPOINTS.settings.warehouses, payload),

  updateWarehouse: (id: string, payload: WarehousePayload): Promise<Warehouse> =>
    env.useMocks
      ? settingsMockRepository.updateWarehouse(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.warehouses, id), payload),

  deleteWarehouse: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteWarehouse(id)
      : sendDelete(withId(API_ENDPOINTS.settings.warehouses, id)),

  listSupplies: (params?: SettingsListParams): Promise<PaginatedResult<Supply>> =>
    env.useMocks ? settingsMockRepository.listSupplies(params) : getJson(API_ENDPOINTS.settings.supplies, params),

  createSupply: (payload: SupplyPayload): Promise<Supply> =>
    env.useMocks
      ? settingsMockRepository.createSupply(payload)
      : sendJson('post', API_ENDPOINTS.settings.supplies, payload),

  updateSupply: (id: string, payload: SupplyPayload): Promise<Supply> =>
    env.useMocks
      ? settingsMockRepository.updateSupply(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.supplies, id), payload),

  deleteSupply: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deleteSupply(id)
      : sendDelete(withId(API_ENDPOINTS.settings.supplies, id)),

  listPaymentMethods: (): Promise<PaymentMethod[]> =>
    env.useMocks ? settingsMockRepository.listPaymentMethods() : getJson(API_ENDPOINTS.settings.paymentMethods),

  createPaymentMethod: (payload: PaymentMethodPayload): Promise<PaymentMethod> =>
    env.useMocks
      ? settingsMockRepository.createPaymentMethod(payload)
      : sendJson('post', API_ENDPOINTS.settings.paymentMethods, payload),

  updatePaymentMethod: (id: string, payload: PaymentMethodPayload): Promise<PaymentMethod> =>
    env.useMocks
      ? settingsMockRepository.updatePaymentMethod(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.paymentMethods, id), payload),

  deletePaymentMethod: (id: string): Promise<void> =>
    env.useMocks
      ? settingsMockRepository.deletePaymentMethod(id)
      : sendDelete(withId(API_ENDPOINTS.settings.paymentMethods, id)),

  getTaxes: (): Promise<TaxSettings> =>
    env.useMocks ? settingsMockRepository.getTaxes() : getJson(API_ENDPOINTS.settings.taxes),

  updateTaxes: (payload: TaxSettings): Promise<TaxSettings> =>
    env.useMocks
      ? settingsMockRepository.updateTaxes(payload)
      : sendJson('put', API_ENDPOINTS.settings.taxes, payload),

  listReasons: (kind?: ReasonKind): Promise<Reason[]> =>
    env.useMocks
      ? settingsMockRepository.listReasons(kind)
      : getJson(API_ENDPOINTS.settings.reasons, kind ? { kind } : undefined),

  createReason: (payload: ReasonPayload): Promise<Reason> =>
    env.useMocks
      ? settingsMockRepository.createReason(payload)
      : sendJson('post', API_ENDPOINTS.settings.reasons, payload),

  updateReason: (id: string, payload: ReasonPayload): Promise<Reason> =>
    env.useMocks
      ? settingsMockRepository.updateReason(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.reasons, id), payload),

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

  getGeneral: (): Promise<GeneralSettings> =>
    env.useMocks ? settingsMockRepository.getGeneral() : getJson(API_ENDPOINTS.settings.general),

  updateGeneral: (payload: GeneralSettings): Promise<GeneralSettings> =>
    env.useMocks
      ? settingsMockRepository.updateGeneral(payload)
      : sendJson('put', API_ENDPOINTS.settings.general, payload),

  getChecklist: (): Promise<ChecklistItem[]> => (env.useMocks ? buildChecklist() : getJson(API_ENDPOINTS.settings.checklist)),

  listZones: (): Promise<Zone[]> =>
    env.useMocks ? settingsMockRepository.listZones() : getJson(API_ENDPOINTS.settings.zones),

  createZone: (payload: ZonePayload): Promise<Zone> =>
    env.useMocks
      ? settingsMockRepository.createZone(payload)
      : sendJson('post', API_ENDPOINTS.settings.zones, payload),

  updateZone: (id: string, payload: ZonePayload): Promise<Zone> =>
    env.useMocks
      ? settingsMockRepository.updateZone(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.zones, id), payload),

  deleteZone: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteZone(id) : sendDelete(withId(API_ENDPOINTS.settings.zones, id)),

  listTables: (): Promise<FloorTable[]> =>
    env.useMocks ? settingsMockRepository.listTables() : getJson(API_ENDPOINTS.settings.tables),

  createTable: (payload: FloorTablePayload): Promise<FloorTable> =>
    env.useMocks
      ? settingsMockRepository.createTable(payload)
      : sendJson('post', API_ENDPOINTS.settings.tables, payload),

  updateTable: (id: string, payload: FloorTablePayload): Promise<FloorTable> =>
    env.useMocks
      ? settingsMockRepository.updateTable(id, payload)
      : sendJson('put', withId(API_ENDPOINTS.settings.tables, id), payload),

  deleteTable: (id: string): Promise<void> =>
    env.useMocks ? settingsMockRepository.deleteTable(id) : sendDelete(withId(API_ENDPOINTS.settings.tables, id)),

  getSchedule: (): Promise<WeeklySchedule> =>
    env.useMocks ? settingsMockRepository.getSchedule() : getJson(API_ENDPOINTS.settings.schedule),

  updateSchedule: (payload: WeeklySchedule): Promise<WeeklySchedule> =>
    env.useMocks
      ? settingsMockRepository.updateSchedule(payload)
      : sendJson('put', API_ENDPOINTS.settings.schedule, payload),
}
