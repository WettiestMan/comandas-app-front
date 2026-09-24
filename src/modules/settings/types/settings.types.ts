import type { PaginationParams } from '@/types/pagination.types'

export interface SettingsListParams extends PaginationParams {
  search?: string
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  category?: string
  warehouseId?: string
  kitchenAreaId?: string
  kind?: ReasonKind
}

export interface RestaurantSettings {
  id: string
  commercialName: string
  legalName: string
  taxId: string
  phone: string
  email: string
  address: string
  currency: string
  currencySymbol: string
  timezone: string
  serviceChargePercent: number
  applyServiceChargeToAllAccounts: boolean
}

export type RestaurantSettingsPayload = Omit<RestaurantSettings, 'id'>

export interface Branch {
  id: string
  name: string
  address: string
  isPrimary: boolean
  zoneCount: number
  warehouseCount: number
}

export type BranchPayload = Omit<Branch, 'id' | 'zoneCount' | 'warehouseCount'>

export type KitchenAreaColor = 'red' | 'blue' | 'green' | 'orange' | 'purple' | 'amber'

export interface KitchenArea {
  id: string
  name: string
  slug: string
  description: string
  icon: string
  color: KitchenAreaColor
  sortOrder: number
  isActive: boolean
  targetTimeMinutes: number
  warningPercent: number
  delayPercent: number
}

export type KitchenAreaPayload = Omit<KitchenArea, 'id'>

export const DISH_CATEGORIES = [
  'Platos Fuertes / Fondos',
  'Entradas y Piques',
  'Bebidas y Coctelería',
  'Postres',
] as const

export type DishCategory = (typeof DISH_CATEGORIES)[number]

export const DISH_SERVICE_COURSES = ['STARTER', 'MAIN', 'DESSERT', 'DRINK', 'OTHER'] as const

export type DishServiceCourse = (typeof DISH_SERVICE_COURSES)[number]

export const DISH_MODIFIERS = [
  'Término de Cocción',
  'Acompañamiento Extra',
  'Restricciones de Ingredientes',
  'Nivel de Picante',
] as const

export type DishModifier = (typeof DISH_MODIFIERS)[number]

export const DISH_ALLERGENS = [
  'Wheat Gluten',
  'Shell Mariscos',
  'Fish Pescado',
  'Milk Lácteos',
  'Egg Huevo',
  'Nut Maní / Frutos Secos',
  'Bean Soya',
] as const

export type DishAllergen = (typeof DISH_ALLERGENS)[number]

export interface Dish {
  id: string
  name: string
  slug: string
  category: DishCategory
  kitchenAreaId: string
  serviceCourse: DishServiceCourse
  salePrice: number
  cost: number
  timeMinutes: number
  sku: string
  description: string
  modifiers: DishModifier[]
  allergens: DishAllergen[]
  recipeItemCount: number
  recipeItems?: DishRecipeItem[]
}

export interface DishRecipeItem {
  id: string
  supplyId: string
  quantity: number
}

export type DishRecipeItemPayload = Omit<DishRecipeItem, 'id'>

export interface DishDetail extends Dish {
  recipeItems: DishRecipeItem[]
}

export type DishPayload = Omit<Dish, 'id' | 'sku' | 'recipeItemCount' | 'recipeItems' | 'serviceCourse'> & {
  sku?: string
  recipeItems?: DishRecipeItemPayload[]
  serviceCourse?: DishServiceCourse
}

export const SUPPLY_CATEGORIES = [
  'Carnes y Aves',
  'Abarrotes y Condimentos',
  'Verduras y Hortalizas',
  'Pescados y Mariscos',
  'Lácteos y Huevos',
  'Licores y Bebidas',
] as const

export type SupplyCategory = (typeof SUPPLY_CATEGORIES)[number]

export const SUPPLY_UNITS = [
  { value: 'kg', label: 'Kilogramo (kg)' },
  { value: 'L', label: 'Litro (L)' },
  { value: 'und', label: 'Unidad (und)' },
] as const

export type SupplyUnit = (typeof SUPPLY_UNITS)[number]['value']

export interface Supply {
  id: string
  code: string
  name: string
  category: SupplyCategory
  unit: SupplyUnit
  currentStock: number
  minStock: number
  avgCost: number
  warehouseId: string
}

export type SupplyPayload = Omit<Supply, 'id' | 'code'> & { code?: string }

export type WarehouseType = 'GENERAL' | 'COCINA' | 'BAR'

export interface Warehouse {
  id: string
  name: string
  description: string
  type: WarehouseType
  itemCount: number
}

export type WarehousePayload = Omit<Warehouse, 'id' | 'itemCount'>

export interface PaymentMethod {
  id: string
  code: string
  name: string
  description: string
  requiresReference: boolean
  allowsChange: boolean
  isActive: boolean
}

export type PaymentMethodPayload = Omit<PaymentMethod, 'id' | 'code'> & { code?: string }

export interface TaxSettings {
  igvPercent: number
  includeTaxInPrices: boolean
  invoicePrefix: string
}

export type ReasonKind = 'cancellation' | 'waste'

export interface Reason {
  id: string
  kind: ReasonKind
  code: string
  name: string
  description: string
  requiresNote: boolean
  isActive: boolean
}

export type ReasonPayload = Omit<Reason, 'id' | 'code'> & { code?: string }

export type OrderStatusColor = 'blue' | 'orange' | 'green' | 'slate' | 'red' | 'purple'

export interface OrderStatus {
  id: string
  name: string
  color: OrderStatusColor
  flowOrder: number
  isVisible: boolean
}

export type OrderStatusPayload = Omit<OrderStatus, 'id' | 'flowOrder'> & {
  flowOrder?: number
}

export interface GeneralSettings {
  systemOnline: boolean
  autoPrintKitchenTickets: boolean
  requireWaiterConfirmation: boolean
  allowNegativeStock: boolean
  defaultPrepTimeMinutes: number
  defaultServiceMode: 'AS_READY' | 'COORDINATED'
  allowChangeServiceModeOnOpen: boolean
  semaphoreWarningPercent: number
  semaphoreDelayPercent: number
  coordinationToleranceMinutes: number
}

export interface ChecklistItem {
  key: string
  label: string
  description: string
  complete: boolean
  route: string
}

export interface Zone {
  id: string
  name: string
  description: string
  isActive: boolean
}

export type ZonePayload = Omit<Zone, 'id'>

export type TableShape = 'square' | 'round'

export interface FloorTable {
  id: string
  name: string
  zoneId: string
  seats: number
  shape: TableShape
  posX: number
  posY: number
  isActive: boolean
}

export type FloorTablePayload = Omit<FloorTable, 'id'>

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface ScheduleDay {
  weekday: Weekday
  label: string
  isOpen: boolean
  openTime: string
  closeTime: string
}

export interface WeeklySchedule {
  days: ScheduleDay[]
}

export interface StaffRoleRef {
  id: string
  code: string
  name: string
}

export interface StaffUser {
  id: string
  name: string
  email: string
  isActive: boolean
  roles: StaffRoleRef[]
  roleIds: string[]
}

export type StaffUserPayload = {
  name: string
  email: string
  password?: string
  isActive: boolean
  roleIds: string[]
}

export interface StaffRole {
  id: string
  code: string
  name: string
  slug: string
  description: string
  isSystem: boolean
  userCount: number
  permissionIds: string[]
}

export type StaffRolePayload = {
  name: string
  description: string
  permissionIds: string[]
}

export interface StaffPermission {
  id: string
  name: string
  slug: string
  group: string
  description: string
  roleIds: string[]
}
