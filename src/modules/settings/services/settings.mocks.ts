import { SettingsValidationError } from '@/utils/errorHandler'
import { slugify } from '@/utils/slugify'
import type {
  Branch,
  BranchPayload,
  Dish,
  DishDetail,
  DishPayload,
  DishRecipeItem,
  DishRecipeItemPayload,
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
  ReasonPayload,
  RestaurantSettings,
  RestaurantSettingsPayload,
  ScheduleDay,
  SettingsListParams,
  Supply,
  SupplyPayload,
  TaxSettings,
  Warehouse,
  WarehousePayload,
  WeeklySchedule,
  Zone,
  ZonePayload,
  StaffPermission,
  StaffRole,
  StaffRolePayload,
  StaffUser,
  StaffUserPayload,
} from '@/modules/settings/types/settings.types'
import { courseFromCategory } from '@/modules/kitchen/constants/kitchen.constants'
import type { PaginatedResult } from '@/types/pagination.types'
import {
  ACCESS_PERMISSION_CATALOG,
  ACCESS_ROLE_CATALOG,
  ACCESS_USER_CATALOG,
  permissionIdFromSlug,
  roleIdFromSlug,
  SYSTEM_ROLE_SLUGS,
} from '@/modules/settings/data/access.catalog'

const DELAY_MS = 220

function wait(ms = DELAY_MS): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function nextCorrelative(prefix: string, existing: string[], pad = 3): string {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i')
  let max = 0
  for (const code of existing) {
    const match = pattern.exec(code)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `${prefix}-${String(max + 1).padStart(pad, '0')}`
}

function skuPrefix(category: string): string {
  if (category === 'Platos Fuertes / Fondos') return 'PLT'
  if (category === 'Entradas y Piques') return 'ENT'
  if (category === 'Bebidas y Coctelería') return 'BEB'
  if (category === 'Postres') return 'POS'
  return 'SKU'
}

function paginate<T>(items: T[], params: SettingsListParams | undefined): PaginatedResult<T> {
  const page = params?.page && params.page > 0 ? params.page : 1
  const pageSize = params?.pageSize && params.pageSize > 0 ? params.pageSize : items.length || 10
  const start = (page - 1) * pageSize
  const slice = items.slice(start, start + pageSize)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize) || 1)

  return {
    items: slice,
    total: items.length,
    page,
    pageSize,
    totalPages,
  }
}

function matchesSearch(haystack: string, search?: string): boolean {
  if (!search?.trim()) {
    return true
  }
  return haystack.toLowerCase().includes(search.trim().toLowerCase())
}

const seedRestaurant: RestaurantSettings = {
  id: 'restaurant-1',
  commercialName: 'Restaurante Sabores del Perú',
  legalName: 'Sabores del Perú Gastronomía S.A.C.',
  taxId: '20601234567',
  phone: '+51 (01) 445-6789',
  email: 'contacto@saboresdelperu.pe',
  address: 'Av. Larco 789, Miraflores, Lima',
  currency: 'PEN',
  currencySymbol: 'S/',
  timezone: 'America/Lima',
  serviceChargePercent: 0,
  applyServiceChargeToAllAccounts: false,
}

const seedBranches: Branch[] = [
  {
    id: 'branch-1',
    name: 'Sede Principal Miraflores',
    address: 'Av. Larco 789, Miraflores',
    isPrimary: true,
    zoneCount: 2,
    warehouseCount: 3,
  },
]

const seedKitchenAreas: KitchenArea[] = [
  {
    id: 'area-hot',
    name: 'Cocina Caliente',
    slug: 'cocina-caliente',
    description: 'Parrilla, wok y fondos calientes.',
    icon: 'flame',
    color: 'red',
    sortOrder: 1,
    isActive: true,
    targetTimeMinutes: 15,
    warningPercent: 70,
    delayPercent: 100,
  },
  {
    id: 'area-cold',
    name: 'Cocina Fría',
    slug: 'cocina-fria',
    description: 'Ceviches, causas y ensaladas.',
    icon: 'snowflake',
    color: 'blue',
    sortOrder: 2,
    isActive: true,
    targetTimeMinutes: 15,
    warningPercent: 70,
    delayPercent: 100,
  },
  {
    id: 'area-bar',
    name: 'Barra',
    slug: 'barra',
    description: 'Bebidas, cócteles y jugos.',
    icon: 'wine',
    color: 'green',
    sortOrder: 3,
    isActive: true,
    targetTimeMinutes: 15,
    warningPercent: 70,
    delayPercent: 100,
  },
  {
    id: 'area-dessert',
    name: 'Postres',
    slug: 'postres',
    description: 'Repostería y postres de servicio.',
    icon: 'cake',
    color: 'orange',
    sortOrder: 4,
    isActive: true,
    targetTimeMinutes: 15,
    warningPercent: 70,
    delayPercent: 100,
  },
]

const seedDishes: Dish[] = (
  [
  {
    id: 'dish-1',
    name: 'Lomo Saltado Criollo Tradicional',
    slug: 'lomo-saltado-criollo-tradicional',
    category: 'Platos Fuertes / Fondos',
    kitchenAreaId: 'area-hot',
    salePrice: 48,
    cost: 18.5,
    timeMinutes: 15,
    sku: 'PLT-001',
    description: 'Lomo de res salteado con cebolla, tomate y papas fritas.',
    modifiers: ['Término de Cocción', 'Acompañamiento Extra'],
    allergens: ['Bean Soya'],
    recipeItemCount: 6,
  },
  {
    id: 'dish-2',
    name: 'Ceviche Clásico de Corvina',
    slug: 'ceviche-clasico-de-corvina',
    category: 'Entradas y Piques',
    kitchenAreaId: 'area-cold',
    salePrice: 42,
    cost: 16,
    timeMinutes: 12,
    sku: 'PLT-002',
    description: 'Corvina marinada en limón sutil con cebolla y ají.',
    modifiers: ['Nivel de Picante', 'Restricciones de Ingredientes'],
    allergens: ['Fish Pescado'],
    recipeItemCount: 3,
  },
  {
    id: 'dish-3',
    name: 'Pisco Sour Clásico (Catedral)',
    slug: 'pisco-sour-clasico-catedral',
    category: 'Bebidas y Coctelería',
    kitchenAreaId: 'area-bar',
    salePrice: 28,
    cost: 8,
    timeMinutes: 5,
    sku: 'BEB-001',
    description: 'Pisco quebranta, jarabe de goma, limón y clara de huevo.',
    modifiers: [],
    allergens: ['Egg Huevo'],
    recipeItemCount: 4,
  },
  {
    id: 'dish-4',
    name: 'Limonada Natural Fría (1 Litro)',
    slug: 'limonada-natural-fria-1-litro',
    category: 'Bebidas y Coctelería',
    kitchenAreaId: 'area-bar',
    salePrice: 18,
    cost: 3.5,
    timeMinutes: 5,
    sku: 'BEB-002',
    description: 'Limonada natural preparada al momento.',
    modifiers: [],
    allergens: [],
    recipeItemCount: 2,
  },
  {
    id: 'dish-5',
    name: 'Ají de Gallina Norteño',
    slug: 'aji-de-gallina-norteno',
    category: 'Platos Fuertes / Fondos',
    kitchenAreaId: 'area-hot',
    salePrice: 36,
    cost: 12,
    timeMinutes: 18,
    sku: 'PLT-003',
    description: 'Pechuga deshilachada en crema de ají amarillo.',
    modifiers: ['Restricciones de Ingredientes'],
    allergens: ['Milk Lácteos', 'Wheat Gluten'],
    recipeItemCount: 5,
  },
  {
    id: 'dish-6',
    name: 'Anticuchos de Corazón',
    slug: 'anticuchos-de-corazon',
    category: 'Entradas y Piques',
    kitchenAreaId: 'area-hot',
    salePrice: 28,
    cost: 9,
    timeMinutes: 12,
    sku: 'ENT-002',
    description: 'Brochetas de corazón a la parrilla con papa y choclo.',
    modifiers: ['Nivel de Picante', 'Acompañamiento Extra'],
    allergens: [],
    recipeItemCount: 4,
  },
  {
    id: 'dish-7',
    name: 'Causa Limeña de Pollo',
    slug: 'causa-limena-de-pollo',
    category: 'Entradas y Piques',
    kitchenAreaId: 'area-cold',
    salePrice: 24,
    cost: 8,
    timeMinutes: 10,
    sku: 'ENT-003',
    description: 'Papa amarilla, ají amarillo y relleno de pollo.',
    modifiers: ['Restricciones de Ingredientes'],
    allergens: ['Egg Huevo'],
    recipeItemCount: 4,
  },
  {
    id: 'dish-8',
    name: 'Arroz con Mariscos',
    slug: 'arroz-con-mariscos',
    category: 'Platos Fuertes / Fondos',
    kitchenAreaId: 'area-hot',
    salePrice: 46,
    cost: 18,
    timeMinutes: 20,
    sku: 'PLT-004',
    description: 'Arroz marinero con mix de mariscos y culantro.',
    modifiers: ['Nivel de Picante'],
    allergens: ['Shell Mariscos', 'Fish Pescado'],
    recipeItemCount: 7,
  },
  {
    id: 'dish-9',
    name: 'Chicha Morada',
    slug: 'chicha-morada',
    category: 'Bebidas y Coctelería',
    kitchenAreaId: 'area-bar',
    salePrice: 10,
    cost: 2,
    timeMinutes: 3,
    sku: 'BEB-003',
    description: 'Refresco de maíz morado con piña y especias.',
    modifiers: [],
    allergens: [],
    recipeItemCount: 3,
  },
  {
    id: 'dish-10',
    name: 'Suspiro Limeño',
    slug: 'suspiro-limeno',
    category: 'Postres',
    kitchenAreaId: 'area-dessert',
    salePrice: 16,
    cost: 4.5,
    timeMinutes: 8,
    sku: 'POS-001',
    description: 'Manjar blanco con merengue de oporto.',
    modifiers: [],
    allergens: ['Milk Lácteos', 'Egg Huevo'],
    recipeItemCount: 3,
  },
  {
    id: 'dish-11',
    name: 'Papa a la Huancaína',
    slug: 'papa-a-la-huancaina',
    category: 'Entradas y Piques',
    kitchenAreaId: 'area-cold',
    salePrice: 18,
    cost: 5,
    timeMinutes: 8,
    sku: 'ENT-004',
    description: 'Papa sancochada con crema de ají amarillo.',
    modifiers: ['Restricciones de Ingredientes'],
    allergens: ['Milk Lácteos', 'Egg Huevo'],
    recipeItemCount: 4,
  },
  {
    id: 'dish-12',
    name: 'Lomo Saltado',
    slug: 'lomo-saltado',
    category: 'Platos Fuertes / Fondos',
    kitchenAreaId: 'area-hot',
    salePrice: 38,
    cost: 16,
    timeMinutes: 15,
    sku: 'PLT-005',
    description: 'Lomo salteado con cebolla, tomate, papas y arroz.',
    modifiers: ['Término de Cocción', 'Acompañamiento Extra', 'Restricciones de Ingredientes'],
    allergens: ['Bean Soya'],
    recipeItemCount: 6,
  },
] satisfies Omit<Dish, 'serviceCourse'>[]).map((dish) => ({
  ...dish,
  serviceCourse: courseFromCategory(dish.category),
}))

const seedWarehouses: Warehouse[] = [
  {
    id: 'wh-central',
    name: 'Almacén Central / Despensa',
    description: 'Almacén principal para recepción de compras y abarrotes',
    type: 'GENERAL',
    itemCount: 11,
  },
  {
    id: 'wh-kitchen',
    name: 'Almacén de Cocina',
    description: 'Stock de insumos en estaciones de cocina',
    type: 'COCINA',
    itemCount: 8,
  },
  {
    id: 'wh-bar',
    name: 'Almacén de Barra y Licores',
    description: 'Bebidas, jarabes y frutas para coctelería',
    type: 'BAR',
    itemCount: 0,
  },
]

const seedSupplies: Supply[] = [
  { id: 'sup-1', code: 'INS-007', name: 'Arroz Superior Extra', category: 'Abarrotes y Condimentos', unit: 'kg', currentStock: 49.5, minStock: 10, avgCost: 4.1, warehouseId: 'wh-central' },
  { id: 'sup-2', code: 'INS-004', name: 'Cebolla Roja', category: 'Verduras y Hortalizas', unit: 'kg', currentStock: 39.42, minStock: 8, avgCost: 3.2, warehouseId: 'wh-kitchen' },
  { id: 'sup-3', code: 'INS-002', name: 'Filete de Corvina Fresca', category: 'Pescados y Mariscos', unit: 'kg', currentStock: 17.46, minStock: 4, avgCost: 35, warehouseId: 'wh-kitchen' },
  { id: 'sup-4', code: 'INS-011', name: 'Huevos de Granja (Claras)', category: 'Lácteos y Huevos', unit: 'und', currentStock: 120, minStock: 24, avgCost: 0.6, warehouseId: 'wh-central' },
  { id: 'sup-5', code: 'INS-010', name: 'Jarabe de Goma', category: 'Licores y Bebidas', unit: 'L', currentStock: 15, minStock: 3, avgCost: 8, warehouseId: 'wh-bar' },
  { id: 'sup-6', code: 'INS-003', name: 'Limón Sutil Peruano', category: 'Verduras y Hortalizas', unit: 'kg', currentStock: 29.7, minStock: 6, avgCost: 5.5, warehouseId: 'wh-kitchen' },
  { id: 'sup-7', code: 'INS-001', name: 'Lomo Fino de Res', category: 'Carnes y Aves', unit: 'kg', currentStock: 24, minStock: 5, avgCost: 42, warehouseId: 'wh-kitchen' },
  { id: 'sup-8', code: 'INS-006', name: 'Papa Amarilla / Canchán', category: 'Verduras y Hortalizas', unit: 'kg', currentStock: 59.25, minStock: 15, avgCost: 2.5, warehouseId: 'wh-central' },
  { id: 'sup-9', code: 'INS-009', name: 'Pisco Quebranta 42°', category: 'Licores y Bebidas', unit: 'L', currentStock: 20, minStock: 4, avgCost: 38, warehouseId: 'wh-bar' },
  { id: 'sup-10', code: 'INS-008', name: 'Salsa de Soya (Sillau)', category: 'Abarrotes y Condimentos', unit: 'L', currentStock: 14.85, minStock: 3, avgCost: 12, warehouseId: 'wh-central' },
  { id: 'sup-11', code: 'INS-005', name: 'Tomate Italiano', category: 'Verduras y Hortalizas', unit: 'kg', currentStock: 19.75, minStock: 5, avgCost: 3.8, warehouseId: 'wh-kitchen' },
]

interface RecipeRecord {
  id: string
  dishId: string
  supplyId: string
  quantity: number
}

function recipeLines(dishId: string, lines: Array<[supplyId: string, quantity: number]>): RecipeRecord[] {
  return lines.map(([supplyId, quantity], index) => ({
    id: `${dishId}-ri-${index + 1}`,
    dishId,
    supplyId,
    quantity,
  }))
}

const seedRecipeItems: RecipeRecord[] = [
  ...recipeLines('dish-1', [
    ['sup-7', 0.18],
    ['sup-2', 0.08],
    ['sup-11', 0.08],
    ['sup-8', 0.2],
    ['sup-1', 0.15],
    ['sup-10', 0.03],
  ]),
  ...recipeLines('dish-2', [
    ['sup-3', 0.25],
    ['sup-6', 0.12],
    ['sup-2', 0.06],
  ]),
  ...recipeLines('dish-3', [
    ['sup-9', 0.06],
    ['sup-5', 0.03],
    ['sup-6', 0.04],
    ['sup-4', 1],
  ]),
  ...recipeLines('dish-4', [
    ['sup-6', 0.2],
    ['sup-5', 0.05],
  ]),
  ...recipeLines('dish-5', [
    ['sup-8', 0.2],
    ['sup-2', 0.06],
    ['sup-4', 1],
    ['sup-1', 0.12],
    ['sup-6', 0.03],
  ]),
  ...recipeLines('dish-6', [
    ['sup-7', 0.16],
    ['sup-2', 0.04],
    ['sup-8', 0.15],
    ['sup-6', 0.03],
  ]),
  ...recipeLines('dish-7', [
    ['sup-8', 0.25],
    ['sup-4', 1],
    ['sup-6', 0.04],
    ['sup-2', 0.04],
  ]),
  ...recipeLines('dish-8', [
    ['sup-1', 0.18],
    ['sup-3', 0.15],
    ['sup-2', 0.06],
    ['sup-11', 0.05],
    ['sup-6', 0.04],
    ['sup-8', 0.08],
    ['sup-10', 0.02],
  ]),
  ...recipeLines('dish-9', [
    ['sup-6', 0.05],
    ['sup-5', 0.04],
    ['sup-1', 0.02],
  ]),
  ...recipeLines('dish-10', [
    ['sup-4', 2],
    ['sup-5', 0.03],
    ['sup-9', 0.01],
  ]),
  ...recipeLines('dish-11', [
    ['sup-8', 0.3],
    ['sup-4', 1],
    ['sup-6', 0.03],
    ['sup-2', 0.03],
  ]),
  ...recipeLines('dish-12', [
    ['sup-7', 0.16],
    ['sup-2', 0.07],
    ['sup-11', 0.07],
    ['sup-8', 0.18],
    ['sup-1', 0.12],
    ['sup-10', 0.025],
  ]),
]

const seedPaymentMethods: PaymentMethod[] = [
  { id: 'pay-1', code: 'CASH', name: 'Efectivo (Caja)', description: 'Caja Física', requiresReference: false, allowsChange: true, isActive: true },
  { id: 'pay-2', code: 'VISA', name: 'Tarjeta Visa', description: 'Pasarela / POS', requiresReference: true, allowsChange: false, isActive: true },
  { id: 'pay-3', code: 'MC', name: 'Tarjeta Mastercard', description: 'Pasarela / POS', requiresReference: true, allowsChange: false, isActive: true },
  { id: 'pay-4', code: 'YAPE', name: 'Yape (Digital)', description: 'Billetera Digital', requiresReference: true, allowsChange: false, isActive: true },
  { id: 'pay-5', code: 'PLIN', name: 'Plin (Digital)', description: 'Billetera Digital', requiresReference: true, allowsChange: false, isActive: false },
]

const seedTaxes: TaxSettings = {
  igvPercent: 18,
  includeTaxInPrices: true,
  invoicePrefix: 'B001',
}

const seedReasons: Reason[] = [
  { id: 'reason-c1', kind: 'cancellation', code: 'ERROR_MESERO', name: 'Error al digitar del mesero', description: 'Se ingresó una orden equivocada en comanda', requiresNote: false, isActive: true },
  { id: 'reason-c2', kind: 'cancellation', code: 'CAMBIO_CLIENTE', name: 'El comensal cambió de opinión / pedido', description: 'El comensal decidió cancelar y salir del local', requiresNote: false, isActive: true },
  { id: 'reason-c3', kind: 'cancellation', code: 'DEMORA_EXCESIVA', name: 'Demora excesiva en la preparación', description: 'El pedido superó el tiempo límite de espera', requiresNote: true, isActive: true },
  { id: 'reason-c4', kind: 'cancellation', code: 'PRODUCTO_AGOTADO', name: 'Insumo o plato agotado en cocina', description: 'No disponible en cocina al procesar pedido', requiresNote: false, isActive: true },
  { id: 'reason-c5', kind: 'cancellation', code: 'CORTESIA_CASA', name: 'Cortesía o reemplazo administrativo', description: 'Anulación autorizada por supervisor', requiresNote: true, isActive: true },
  { id: 'reason-w1', kind: 'waste', code: 'PRODUCTO_VENCIDO', name: 'Insumo vencido / Caducado', description: '', requiresNote: false, isActive: true },
  { id: 'reason-w2', kind: 'waste', code: 'ERROR_PREPARACION', name: 'Error de preparación / Quemado / Exceso de sal', description: '', requiresNote: true, isActive: true },
  { id: 'reason-w3', kind: 'waste', code: 'DERRAME_ROTURA', name: 'Derrame accidental / Rotura de frasco', description: '', requiresNote: false, isActive: true },
  { id: 'reason-w4', kind: 'waste', code: 'PRODUCTO_DANADO', name: 'Mal estado al abrir empaque / Dañado por frío', description: '', requiresNote: false, isActive: true },
  { id: 'reason-w5', kind: 'waste', code: 'DIFERENCIA_CONTEO', name: 'Ajuste por conteo físico de inventario', description: '', requiresNote: true, isActive: true },
]

const seedOrderStatuses: OrderStatus[] = [
  { id: 'st-1', name: 'Recibido', color: 'blue', flowOrder: 1, isVisible: true },
  { id: 'st-2', name: 'En Preparación', color: 'orange', flowOrder: 2, isVisible: true },
  { id: 'st-3', name: 'Listo', color: 'green', flowOrder: 3, isVisible: true },
  { id: 'st-4', name: 'Entregado', color: 'slate', flowOrder: 4, isVisible: true },
  { id: 'st-5', name: 'Cancelado', color: 'red', flowOrder: 5, isVisible: false },
]

const seedGeneral: GeneralSettings = {
  systemOnline: true,
  autoPrintKitchenTickets: true,
  requireWaiterConfirmation: false,
  allowNegativeStock: false,
  defaultPrepTimeMinutes: 15,
  defaultServiceMode: 'COORDINATED',
  allowChangeServiceModeOnOpen: true,
  semaphoreWarningPercent: 70,
  semaphoreDelayPercent: 100,
  coordinationToleranceMinutes: 5,
}

const seedZones: Zone[] = [
  { id: 'zone-1', name: 'Salón Principal', description: 'Área interior junto a la barra', isActive: true },
  { id: 'zone-2', name: 'Terraza', description: 'Mesas al aire libre', isActive: true },
]

const seedTables: FloorTable[] = [
  { id: 'tbl-1', name: 'M-01', zoneId: 'zone-1', seats: 4, shape: 'square', posX: 1, posY: 1, isActive: true },
  { id: 'tbl-2', name: 'M-02', zoneId: 'zone-1', seats: 2, shape: 'round', posX: 2, posY: 1, isActive: true },
  { id: 'tbl-3', name: 'M-03', zoneId: 'zone-1', seats: 4, shape: 'square', posX: 3, posY: 1, isActive: true },
  { id: 'tbl-4', name: 'M-04', zoneId: 'zone-1', seats: 6, shape: 'square', posX: 4, posY: 1, isActive: true },
  { id: 'tbl-5', name: 'M-05', zoneId: 'zone-1', seats: 4, shape: 'round', posX: 1, posY: 2, isActive: true },
  { id: 'tbl-6', name: 'M-06', zoneId: 'zone-1', seats: 4, shape: 'square', posX: 2, posY: 2, isActive: true },
  { id: 'tbl-7', name: 'M-07', zoneId: 'zone-1', seats: 2, shape: 'round', posX: 3, posY: 2, isActive: true },
  { id: 'tbl-8', name: 'M-08', zoneId: 'zone-1', seats: 4, shape: 'square', posX: 4, posY: 2, isActive: true },
  { id: 'tbl-9', name: 'M-09', zoneId: 'zone-1', seats: 4, shape: 'square', posX: 1, posY: 3, isActive: true },
  { id: 'tbl-10', name: 'M-10', zoneId: 'zone-1', seats: 6, shape: 'square', posX: 2, posY: 3, isActive: true },
  { id: 'tbl-11', name: 'M-11', zoneId: 'zone-1', seats: 4, shape: 'round', posX: 3, posY: 3, isActive: true },
  { id: 'tbl-12', name: 'M-12', zoneId: 'zone-1', seats: 8, shape: 'square', posX: 4, posY: 3, isActive: false },
]

const seedSchedule: ScheduleDay[] = [
  { weekday: 1, label: 'Lunes', isOpen: true, openTime: '12:00', closeTime: '23:00' },
  { weekday: 2, label: 'Martes', isOpen: true, openTime: '12:00', closeTime: '23:00' },
  { weekday: 3, label: 'Miércoles', isOpen: true, openTime: '12:00', closeTime: '23:00' },
  { weekday: 4, label: 'Jueves', isOpen: true, openTime: '12:00', closeTime: '23:30' },
  { weekday: 5, label: 'Viernes', isOpen: true, openTime: '12:00', closeTime: '00:00' },
  { weekday: 6, label: 'Sábado', isOpen: true, openTime: '12:00', closeTime: '00:00' },
  { weekday: 0, label: 'Domingo', isOpen: true, openTime: '12:00', closeTime: '22:00' },
]

const seedPermissions: StaffPermission[] = ACCESS_PERMISSION_CATALOG.map((item) => ({
  id: permissionIdFromSlug(item.slug),
  name: item.name,
  slug: item.slug,
  group: item.group,
  description: '',
  roleIds: [],
}))

const seedRoles: StaffRole[] = ACCESS_ROLE_CATALOG.map((item) => ({
  id: roleIdFromSlug(item.slug),
  code: item.slug.toUpperCase(),
  name: item.name,
  slug: item.slug,
  description: item.description,
  isSystem: true,
  userCount: 0,
  permissionIds: item.permissions.map((slug) => permissionIdFromSlug(slug)),
}))

const seedUsers: StaffUser[] = ACCESS_USER_CATALOG.map((item, index) => {
  const role = seedRoles.find((entry) => entry.slug === item.role)
  return {
    id: `user-${index + 1}`,
    name: item.name,
    email: item.email,
    isActive: true,
    roles: role ? [{ id: role.id, code: role.code, name: role.name }] : [],
    roleIds: role ? [role.id] : [],
  }
})

function syncAccessCounts() {
  for (const permission of db.permissions) {
    permission.roleIds = db.roles.filter((role) => role.permissionIds.includes(permission.id)).map((role) => role.id)
  }
  for (const role of db.roles) {
    role.userCount = db.users.filter((user) => user.roleIds.includes(role.id)).length
  }
}

function presentUser(user: StaffUser): StaffUser {
  return {
    ...user,
    roles: user.roleIds
      .map((id) => db.roles.find((role) => role.id === id))
      .filter((role): role is StaffRole => Boolean(role))
      .map((role) => ({ id: role.id, code: role.code, name: role.name })),
  }
}

interface SettingsDb {
  restaurant: RestaurantSettings
  branches: Branch[]
  kitchenAreas: KitchenArea[]
  dishes: Dish[]
  recipeItems: RecipeRecord[]
  warehouses: Warehouse[]
  supplies: Supply[]
  paymentMethods: PaymentMethod[]
  taxes: TaxSettings
  reasons: Reason[]
  orderStatuses: OrderStatus[]
  general: GeneralSettings
  zones: Zone[]
  tables: FloorTable[]
  schedule: ScheduleDay[]
  permissions: StaffPermission[]
  roles: StaffRole[]
  users: StaffUser[]
}

function createDb(): SettingsDb {
  return structuredClone({
    restaurant: seedRestaurant,
    branches: seedBranches,
    kitchenAreas: seedKitchenAreas,
    dishes: seedDishes,
    recipeItems: seedRecipeItems,
    warehouses: seedWarehouses,
    supplies: seedSupplies,
    paymentMethods: seedPaymentMethods,
    taxes: seedTaxes,
    reasons: seedReasons,
    orderStatuses: seedOrderStatuses,
    general: seedGeneral,
    zones: seedZones,
    tables: seedTables,
    schedule: seedSchedule,
    permissions: seedPermissions,
    roles: seedRoles,
    users: seedUsers,
  })
}

let db = createDb()
refreshCounts()

function refreshCounts(): void {
  for (const warehouse of db.warehouses) {
    warehouse.itemCount = db.supplies.filter((item) => item.warehouseId === warehouse.id).length
  }
  for (const branch of db.branches) {
    branch.zoneCount = db.zones.length
    branch.warehouseCount = db.warehouses.length
  }
  syncAccessCounts()
}

export function resetSettingsMocks(): void {
  db = createDb()
  refreshCounts()
}

function requireFound<T>(item: T | undefined, message = 'El registro no existe.'): T {
  if (!item) {
    throw new SettingsValidationError({ id: message })
  }
  return item
}

function presentRecipeItem(item: RecipeRecord): DishRecipeItem {
  return { id: item.id, supplyId: item.supplyId, quantity: item.quantity }
}

function presentDish(dish: Dish): DishDetail {
  const recipeItems = db.recipeItems.filter((item) => item.dishId === dish.id).map(presentRecipeItem)
  return {
    ...structuredClone(dish),
    serviceCourse: dish.serviceCourse ?? courseFromCategory(dish.category),
    recipeItemCount: recipeItems.length,
    recipeItems,
  }
}

function presentDishDetail(dish: Dish): DishDetail {
  return presentDish(dish)
}

function replaceRecipe(dishId: string, items: DishRecipeItemPayload[] | undefined): void {
  if (items === undefined) return
  const fields: Record<string, string> = {}
  const seen = new Set<string>()
  for (const [index, item] of items.entries()) {
    if (!item.supplyId || !db.supplies.some((supply) => supply.id === item.supplyId)) {
      fields[`recipeItems.${index}.supplyId`] = 'Selecciona un insumo válido.'
    } else if (seen.has(item.supplyId)) {
      fields[`recipeItems.${index}.supplyId`] = 'Este insumo ya está en la receta.'
    }
    if (!(item.quantity > 0)) {
      fields[`recipeItems.${index}.quantity`] = 'La cantidad debe ser mayor a 0.'
    }
    seen.add(item.supplyId)
  }
  if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
  db.recipeItems = db.recipeItems.filter((item) => item.dishId !== dishId)
  for (const item of items) {
    db.recipeItems.push({
      id: createId('ri'),
      dishId,
      supplyId: item.supplyId,
      quantity: item.quantity,
    })
  }
}

function validateTablePayload(payload: FloorTablePayload): Record<string, string> {
  const fields: Record<string, string> = {}
  if (!payload.name.trim()) fields.name = 'El nombre de la mesa es obligatorio.'
  if (!Number.isInteger(payload.seats) || payload.seats < 1) {
    fields.seats = 'La mesa debe tener al menos 1 asiento.'
  }
  if (!db.zones.some((zone) => zone.id === payload.zoneId)) {
    fields.zoneId = 'Selecciona un ambiente válido.'
  }
  return fields
}

export const settingsMockRepository = {
  async getRestaurant(): Promise<RestaurantSettings> {
    await wait()
    return structuredClone(db.restaurant)
  },

  async updateRestaurant(payload: RestaurantSettingsPayload): Promise<RestaurantSettings> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.commercialName.trim()) fields.commercialName = 'El nombre comercial es obligatorio.'
    if (!payload.legalName.trim()) fields.legalName = 'La razón social es obligatoria.'
    if (!payload.taxId.trim()) fields.taxId = 'El RUC / ID fiscal es obligatorio.'
    if (!payload.email.trim()) fields.email = 'El correo es obligatorio.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) fields.email = 'Ingresa un correo válido.'
    if (payload.serviceChargePercent < 0 || payload.serviceChargePercent > 100) {
      fields.serviceChargePercent = 'El cargo por servicio debe estar entre 0 y 100.'
    }
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)

    db.restaurant = { ...db.restaurant, ...payload }
    return structuredClone(db.restaurant)
  },

  async listBranches(): Promise<Branch[]> {
    await wait()
    refreshCounts()
    return structuredClone(db.branches)
  },

  async createBranch(payload: BranchPayload): Promise<Branch> {
    await wait()
    if (db.branches.length > 0) {
      throw new SettingsValidationError({ name: 'Solo se permite una sede.' })
    }
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre de la sede es obligatorio.' })
    const branch: Branch = {
      id: createId('branch'),
      name: payload.name.trim(),
      address: payload.address.trim(),
      isPrimary: payload.isPrimary,
      zoneCount: db.zones.length,
      warehouseCount: db.warehouses.length,
    }
    if (branch.isPrimary) {
      db.branches = db.branches.map((item) => ({ ...item, isPrimary: false }))
    }
    db.branches.push(branch)
    return structuredClone(branch)
  },

  async updateBranch(id: string, payload: BranchPayload): Promise<Branch> {
    await wait()
    const current = requireFound(db.branches.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre de la sede es obligatorio.' })
    if (payload.isPrimary) {
      db.branches = db.branches.map((item) => ({ ...item, isPrimary: item.id === id }))
    }
    Object.assign(current, { name: payload.name.trim(), address: payload.address.trim(), isPrimary: payload.isPrimary })
    refreshCounts()
    return structuredClone(current)
  },

  async deleteBranch(id: string): Promise<void> {
    await wait()
    const current = requireFound(db.branches.find((item) => item.id === id))
    if (current.isPrimary) {
      throw new SettingsValidationError({ id: 'No se puede eliminar la sede principal.' })
    }
    db.branches = db.branches.filter((item) => item.id !== id)
  },

  async listKitchenAreas(): Promise<KitchenArea[]> {
    await wait()
    return structuredClone(db.kitchenAreas)
  },

  async createKitchenArea(payload: KitchenAreaPayload): Promise<KitchenArea> {
    await wait()
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del área es obligatorio.' })
    const slug = payload.slug.trim() || slugify(payload.name)
    if (db.kitchenAreas.some((item) => item.slug === slug)) {
      throw new SettingsValidationError({ slug: 'Ya existe un área con este identificador.' })
    }
    const area: KitchenArea = {
      ...payload,
      id: createId('area'),
      name: payload.name.trim(),
      slug,
      description: payload.description?.trim() ?? '',
      icon: payload.icon || 'utensils',
      sortOrder: payload.sortOrder ?? db.kitchenAreas.length + 1,
      isActive: payload.isActive ?? true,
    }
    db.kitchenAreas.push(area)
    return structuredClone(area)
  },

  async updateKitchenArea(id: string, payload: KitchenAreaPayload): Promise<KitchenArea> {
    await wait()
    const current = requireFound(db.kitchenAreas.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del área es obligatorio.' })
    const slug = payload.slug.trim() || slugify(payload.name)
    if (db.kitchenAreas.some((item) => item.slug === slug && item.id !== id)) {
      throw new SettingsValidationError({ slug: 'Ya existe un área con este identificador.' })
    }
    Object.assign(current, { ...payload, name: payload.name.trim(), slug })
    return structuredClone(current)
  },

  async deleteKitchenArea(id: string): Promise<void> {
    await wait()
    requireFound(db.kitchenAreas.find((item) => item.id === id))
    if (db.dishes.some((dish) => dish.kitchenAreaId === id)) {
      throw new SettingsValidationError({ id: 'No se puede eliminar: hay platos asignados a esta área.' })
    }
    db.kitchenAreas = db.kitchenAreas.filter((item) => item.id !== id)
  },

  async listDishes(params?: SettingsListParams): Promise<PaginatedResult<Dish>> {
    await wait()
    let items = [...db.dishes]
    if (params?.search) {
      items = items.filter((dish) => matchesSearch(`${dish.name} ${dish.category} ${dish.sku}`, params.search))
    }
    if (params?.kitchenAreaId) {
      items = items.filter((dish) => dish.kitchenAreaId === params.kitchenAreaId)
    }
    if (params?.category) {
      items = items.filter((dish) => dish.category === params.category)
    }
    const sortBy = params?.sortBy ?? 'name'
    const dir = params?.sortDir === 'desc' ? -1 : 1
    items.sort((a, b) => {
      const left = String(a[sortBy as keyof Dish] ?? '')
      const right = String(b[sortBy as keyof Dish] ?? '')
      return left.localeCompare(right, 'es') * dir
    })
    return paginate(
      items.map((dish) => presentDish(dish)),
      { ...params, pageSize: params?.pageSize ?? 10 },
    )
  },

  async getDish(id: string): Promise<DishDetail> {
    await wait()
    return presentDishDetail(requireFound(db.dishes.find((item) => item.id === id)))
  },

  async createDish(payload: DishPayload): Promise<DishDetail> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.name.trim()) fields.name = 'El nombre del plato es obligatorio.'
    if (payload.salePrice < 0) fields.salePrice = 'El precio no puede ser negativo.'
    if (payload.timeMinutes <= 0) fields.timeMinutes = 'El tiempo debe ser mayor a 0.'
    const slug = payload.slug.trim() || slugify(payload.name)
    if (slug && db.dishes.some((item) => item.slug === slug)) fields.slug = 'Ya existe un plato con este slug.'
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const { recipeItems, ...dishFields } = payload
    const dish: Dish = {
      ...dishFields,
      id: createId('dish'),
      name: payload.name.trim(),
      slug,
      sku: nextCorrelative(skuPrefix(payload.category), db.dishes.map((item) => item.sku)),
      description: payload.description.trim(),
      serviceCourse: payload.serviceCourse ?? courseFromCategory(payload.category),
      recipeItemCount: 0,
    }
    db.dishes.unshift(dish)
    replaceRecipe(dish.id, recipeItems ?? [])
    return presentDishDetail(dish)
  },

  async updateDish(id: string, payload: DishPayload): Promise<DishDetail> {
    await wait()
    const current = requireFound(db.dishes.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del plato es obligatorio.' })
    const slug = payload.slug.trim() || slugify(payload.name)
    if (db.dishes.some((item) => item.slug === slug && item.id !== id)) {
      throw new SettingsValidationError({ slug: 'Ya existe un plato con este slug.' })
    }
    const { recipeItems, ...dishFields } = payload
    Object.assign(current, {
      ...dishFields,
      name: payload.name.trim(),
      slug,
      sku: current.sku,
      description: payload.description.trim(),
      serviceCourse: payload.serviceCourse ?? courseFromCategory(payload.category),
    })
    replaceRecipe(id, recipeItems)
    return presentDishDetail(current)
  },

  async duplicateDish(id: string): Promise<DishDetail> {
    await wait()
    const current = requireFound(db.dishes.find((item) => item.id === id))
    const copy: Dish = {
      ...structuredClone(current),
      id: createId('dish'),
      name: `${current.name} (copia)`,
      slug: `${current.slug}-copia-${Date.now().toString(36)}`,
      sku: nextCorrelative(skuPrefix(current.category), db.dishes.map((item) => item.sku)),
    }
    db.dishes.unshift(copy)
    replaceRecipe(
      copy.id,
      db.recipeItems
        .filter((item) => item.dishId === current.id)
        .map((item) => ({ supplyId: item.supplyId, quantity: item.quantity })),
    )
    return presentDishDetail(copy)
  },

  async deleteDish(id: string): Promise<void> {
    await wait()
    requireFound(db.dishes.find((item) => item.id === id))
    db.dishes = db.dishes.filter((item) => item.id !== id)
    db.recipeItems = db.recipeItems.filter((item) => item.dishId !== id)
  },

  async listWarehouses(): Promise<Warehouse[]> {
    await wait()
    refreshCounts()
    return structuredClone(db.warehouses)
  },

  async createWarehouse(payload: WarehousePayload): Promise<Warehouse> {
    await wait()
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del almacén es obligatorio.' })
    const warehouse: Warehouse = { ...payload, id: createId('wh'), name: payload.name.trim(), itemCount: 0 }
    db.warehouses.push(warehouse)
    return structuredClone(warehouse)
  },

  async updateWarehouse(id: string, payload: WarehousePayload): Promise<Warehouse> {
    await wait()
    const current = requireFound(db.warehouses.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del almacén es obligatorio.' })
    Object.assign(current, { ...payload, name: payload.name.trim() })
    refreshCounts()
    return structuredClone(current)
  },

  async deleteWarehouse(id: string): Promise<void> {
    await wait()
    requireFound(db.warehouses.find((item) => item.id === id))
    if (db.supplies.some((item) => item.warehouseId === id)) {
      throw new SettingsValidationError({ id: 'No se puede eliminar: hay insumos en este almacén.' })
    }
    db.warehouses = db.warehouses.filter((item) => item.id !== id)
  },

  async listSupplies(params?: SettingsListParams): Promise<PaginatedResult<Supply>> {
    await wait()
    let items = [...db.supplies]
    if (params?.search) {
      items = items.filter((item) => matchesSearch(`${item.code} ${item.name} ${item.category}`, params.search))
    }
    if (params?.category) {
      items = items.filter((item) => item.category === params.category)
    }
    if (params?.warehouseId) {
      items = items.filter((item) => item.warehouseId === params.warehouseId)
    }
    const sortBy = params?.sortBy ?? 'name'
    const dir = params?.sortDir === 'desc' ? -1 : 1
    items.sort((a, b) => String(a[sortBy as keyof Supply] ?? '').localeCompare(String(b[sortBy as keyof Supply] ?? ''), 'es') * dir)
    return paginate(items, { ...params, pageSize: params?.pageSize ?? 10 })
  },

  async createSupply(payload: SupplyPayload): Promise<Supply> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.name.trim()) fields.name = 'El nombre del insumo es obligatorio.'
    if (payload.minStock < 0) fields.minStock = 'El stock mínimo no puede ser negativo.'
    if (payload.avgCost < 0) fields.avgCost = 'El costo no puede ser negativo.'
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const supply: Supply = {
      ...payload,
      id: createId('sup'),
      code: nextCorrelative('INS', db.supplies.map((item) => item.code)),
      name: payload.name.trim(),
    }
    db.supplies.unshift(supply)
    refreshCounts()
    return structuredClone(supply)
  },

  async updateSupply(id: string, payload: SupplyPayload): Promise<Supply> {
    await wait()
    const current = requireFound(db.supplies.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del insumo es obligatorio.' })
    Object.assign(current, { ...payload, code: current.code, name: payload.name.trim() })
    refreshCounts()
    return structuredClone(current)
  },

  async deleteSupply(id: string): Promise<void> {
    await wait()
    requireFound(db.supplies.find((item) => item.id === id))
    if (db.recipeItems.some((item) => item.supplyId === id)) {
      throw new SettingsValidationError({ id: 'No se puede eliminar: el insumo está en una receta.' })
    }
    db.supplies = db.supplies.filter((item) => item.id !== id)
    refreshCounts()
  },

  async listPaymentMethods(): Promise<PaymentMethod[]> {
    await wait()
    return structuredClone(db.paymentMethods)
  },

  async createPaymentMethod(payload: PaymentMethodPayload): Promise<PaymentMethod> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.name.trim()) fields.name = 'El nombre es obligatorio.'
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const method: PaymentMethod = {
      ...payload,
      id: createId('pay'),
      code: nextCorrelative('PAG', db.paymentMethods.map((item) => item.code)),
      name: payload.name.trim(),
      description: payload.description.trim(),
    }
    db.paymentMethods.push(method)
    return structuredClone(method)
  },

  async updatePaymentMethod(id: string, payload: PaymentMethodPayload): Promise<PaymentMethod> {
    await wait()
    const current = requireFound(db.paymentMethods.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre es obligatorio.' })
    Object.assign(current, {
      ...payload,
      code: current.code,
      name: payload.name.trim(),
      description: payload.description.trim(),
    })
    return structuredClone(current)
  },

  async deletePaymentMethod(id: string): Promise<void> {
    await wait()
    requireFound(db.paymentMethods.find((item) => item.id === id))
    db.paymentMethods = db.paymentMethods.filter((item) => item.id !== id)
  },

  async getTaxes(): Promise<TaxSettings> {
    await wait()
    return structuredClone(db.taxes)
  },

  async updateTaxes(payload: TaxSettings): Promise<TaxSettings> {
    await wait()
    if (payload.igvPercent < 0 || payload.igvPercent > 100) {
      throw new SettingsValidationError({ igvPercent: 'El IGV debe estar entre 0 y 100.' })
    }
    db.taxes = { ...payload, invoicePrefix: payload.invoicePrefix.trim() }
    return structuredClone(db.taxes)
  },

  async listReasons(kind?: Reason['kind']): Promise<Reason[]> {
    await wait()
    const items = kind ? db.reasons.filter((item) => item.kind === kind) : db.reasons
    return structuredClone(items)
  },

  async createReason(payload: ReasonPayload): Promise<Reason> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.name.trim()) fields.name = 'El nombre es obligatorio.'
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const prefix = payload.kind === 'waste' ? 'MER' : 'CAN'
    const reason: Reason = {
      ...payload,
      id: createId('reason'),
      code: nextCorrelative(prefix, db.reasons.filter((item) => item.kind === payload.kind).map((item) => item.code)),
      name: payload.name.trim(),
      description: payload.description.trim(),
    }
    db.reasons.push(reason)
    return structuredClone(reason)
  },

  async updateReason(id: string, payload: ReasonPayload): Promise<Reason> {
    await wait()
    const current = requireFound(db.reasons.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre es obligatorio.' })
    Object.assign(current, {
      ...payload,
      code: current.code,
      name: payload.name.trim(),
      description: payload.description.trim(),
    })
    return structuredClone(current)
  },

  async deleteReason(id: string): Promise<void> {
    await wait()
    requireFound(db.reasons.find((item) => item.id === id))
    db.reasons = db.reasons.filter((item) => item.id !== id)
  },

  async listOrderStatuses(): Promise<OrderStatus[]> {
    await wait()
    return structuredClone([...db.orderStatuses].sort((a, b) => a.flowOrder - b.flowOrder))
  },

  async createOrderStatus(payload: OrderStatusPayload): Promise<OrderStatus> {
    await wait()
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del estado es obligatorio.' })
    const nextOrder = db.orderStatuses.reduce((max, item) => Math.max(max, item.flowOrder), 0) + 1
    const status: OrderStatus = {
      id: createId('st'),
      name: payload.name.trim(),
      color: payload.color,
      flowOrder: payload.flowOrder ?? nextOrder,
      isVisible: payload.isVisible,
    }
    db.orderStatuses.push(status)
    return structuredClone(status)
  },

  async updateOrderStatus(id: string, payload: OrderStatusPayload): Promise<OrderStatus> {
    await wait()
    const current = requireFound(db.orderStatuses.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del estado es obligatorio.' })
    Object.assign(current, { name: payload.name.trim(), color: payload.color, isVisible: payload.isVisible })
    if (payload.flowOrder !== undefined) current.flowOrder = payload.flowOrder
    return structuredClone(current)
  },

  async deleteOrderStatus(id: string): Promise<void> {
    await wait()
    requireFound(db.orderStatuses.find((item) => item.id === id))
    if (db.orderStatuses.length <= 1) {
      throw new SettingsValidationError({ id: 'Debe existir al menos un estado de pedido.' })
    }
    db.orderStatuses = db.orderStatuses.filter((item) => item.id !== id)
    db.orderStatuses
      .slice()
      .sort((a, b) => a.flowOrder - b.flowOrder)
      .forEach((item, index) => {
        item.flowOrder = index + 1
      })
  },

  async reorderOrderStatuses(ids: string[]): Promise<OrderStatus[]> {
    await wait()
    ids.forEach((id, index) => {
      const current = db.orderStatuses.find((item) => item.id === id)
      if (current) current.flowOrder = index + 1
    })
    return structuredClone([...db.orderStatuses].sort((a, b) => a.flowOrder - b.flowOrder))
  },

  async getGeneral(): Promise<GeneralSettings> {
    await wait()
    return structuredClone(db.general)
  },

  async updateGeneral(payload: GeneralSettings): Promise<GeneralSettings> {
    await wait()
    if (payload.defaultPrepTimeMinutes <= 0) {
      throw new SettingsValidationError({ defaultPrepTimeMinutes: 'El tiempo por defecto debe ser mayor a 0.' })
    }
    if (payload.semaphoreWarningPercent <= 0 || payload.semaphoreWarningPercent > payload.semaphoreDelayPercent) {
      throw new SettingsValidationError({ semaphoreWarningPercent: 'La advertencia debe ser menor o igual a la demora.' })
    }
    db.general = { ...payload }
    return structuredClone(db.general)
  },

  async listZones(): Promise<Zone[]> {
    await wait()
    return structuredClone(db.zones)
  },

  async createZone(payload: ZonePayload): Promise<Zone> {
    await wait()
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del ambiente es obligatorio.' })
    if (db.zones.some((item) => item.name.toLowerCase() === payload.name.trim().toLowerCase())) {
      throw new SettingsValidationError({ name: 'Ya existe un ambiente con este nombre.' })
    }
    const zone: Zone = { ...payload, id: createId('zone'), name: payload.name.trim(), description: payload.description.trim() }
    db.zones.push(zone)
    refreshCounts()
    return structuredClone(zone)
  },

  async updateZone(id: string, payload: ZonePayload): Promise<Zone> {
    await wait()
    const current = requireFound(db.zones.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del ambiente es obligatorio.' })
    if (db.zones.some((item) => item.id !== id && item.name.toLowerCase() === payload.name.trim().toLowerCase())) {
      throw new SettingsValidationError({ name: 'Ya existe un ambiente con este nombre.' })
    }
    Object.assign(current, { ...payload, name: payload.name.trim(), description: payload.description.trim() })
    return structuredClone(current)
  },

  async deleteZone(id: string): Promise<void> {
    await wait()
    requireFound(db.zones.find((item) => item.id === id))
    if (db.tables.some((item) => item.zoneId === id)) {
      throw new SettingsValidationError({ id: 'No se puede eliminar: hay mesas en este ambiente.' })
    }
    db.zones = db.zones.filter((item) => item.id !== id)
    refreshCounts()
  },

  async listTables(): Promise<FloorTable[]> {
    await wait()
    return structuredClone(db.tables)
  },

  async createTable(payload: FloorTablePayload): Promise<FloorTable> {
    await wait()
    const fields = validateTablePayload(payload)
    const name = payload.name.trim()
    if (db.tables.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      fields.name = 'Ya existe una mesa con este nombre.'
    }
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const table: FloorTable = { ...payload, id: createId('tbl'), name }
    db.tables.push(table)
    return structuredClone(table)
  },

  async updateTable(id: string, payload: FloorTablePayload): Promise<FloorTable> {
    await wait()
    const current = requireFound(db.tables.find((item) => item.id === id))
    const fields = validateTablePayload(payload)
    const name = payload.name.trim()
    if (db.tables.some((item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) {
      fields.name = 'Ya existe una mesa con este nombre.'
    }
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    Object.assign(current, { ...payload, name })
    return structuredClone(current)
  },

  async deleteTable(id: string): Promise<void> {
    await wait()
    requireFound(db.tables.find((item) => item.id === id))
    db.tables = db.tables.filter((item) => item.id !== id)
  },

  async getSchedule(): Promise<WeeklySchedule> {
    await wait()
    return { days: structuredClone(db.schedule) }
  },

  async updateSchedule(payload: WeeklySchedule): Promise<WeeklySchedule> {
    await wait()
    for (const day of payload.days) {
      if (day.isOpen && day.openTime >= day.closeTime && day.closeTime !== '00:00') {
        throw new SettingsValidationError({ [day.weekday]: `Horario inválido para ${day.label}.` })
      }
    }
    db.schedule = structuredClone(payload.days)
    return { days: structuredClone(db.schedule) }
  },

  async listUsers(params?: SettingsListParams): Promise<PaginatedResult<StaffUser>> {
    await wait()
    syncAccessCounts()
    let items = db.users.map(presentUser)
    if (params?.search) {
      items = items.filter((item) => matchesSearch(`${item.name} ${item.email}`, params.search))
    }
    return paginate(items, { ...params, pageSize: params?.pageSize ?? 10 })
  },

  async createUser(payload: StaffUserPayload): Promise<StaffUser> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.name.trim()) fields.name = 'El nombre es obligatorio.'
    if (!payload.email.trim()) fields.email = 'El correo es obligatorio.'
    else if (db.users.some((item) => item.email === payload.email.trim().toLowerCase())) {
      fields.email = 'Ya existe un usuario con este correo.'
    }
    if (!payload.password || payload.password.length < 8) fields.password = 'La contraseña debe tener al menos 8 caracteres.'
    if (payload.roleIds.length < 1) fields.roleIds = 'Selecciona al menos un rol.'
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const user: StaffUser = {
      id: createId('user'),
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      isActive: payload.isActive,
      roleIds: [...payload.roleIds],
      roles: [],
    }
    db.users.unshift(user)
    syncAccessCounts()
    return presentUser(user)
  },

  async updateUser(id: string, payload: StaffUserPayload): Promise<StaffUser> {
    await wait()
    const current = requireFound(db.users.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre es obligatorio.' })
    if (db.users.some((item) => item.id !== id && item.email === payload.email.trim().toLowerCase())) {
      throw new SettingsValidationError({ email: 'Ya existe un usuario con este correo.' })
    }
    if (payload.password && payload.password.length < 8) {
      throw new SettingsValidationError({ password: 'La contraseña debe tener al menos 8 caracteres.' })
    }
    if (payload.roleIds.length < 1) throw new SettingsValidationError({ roleIds: 'Selecciona al menos un rol.' })
    Object.assign(current, {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      isActive: payload.isActive,
      roleIds: [...payload.roleIds],
    })
    syncAccessCounts()
    return presentUser(current)
  },

  async deleteUser(id: string): Promise<void> {
    await wait()
    requireFound(db.users.find((item) => item.id === id))
    db.users = db.users.filter((item) => item.id !== id)
    syncAccessCounts()
  },

  async listRoles(): Promise<StaffRole[]> {
    await wait()
    syncAccessCounts()
    return structuredClone(db.roles)
  },

  async createRole(payload: StaffRolePayload): Promise<StaffRole> {
    await wait()
    const fields: Record<string, string> = {}
    if (!payload.name.trim()) fields.name = 'El nombre del rol es obligatorio.'
    else if (db.roles.some((item) => item.name.toLowerCase() === payload.name.trim().toLowerCase())) {
      fields.name = 'Ya existe un rol con este nombre.'
    }
    if (payload.permissionIds.length < 1) fields.permissionIds = 'Asigna al menos un permiso.'
    if (Object.keys(fields).length > 0) throw new SettingsValidationError(fields)
    const slug = slugify(payload.name) || 'rol'
    const role: StaffRole = {
      id: createId('role'),
      slug,
      code: slug.toUpperCase(),
      name: payload.name.trim(),
      description: payload.description.trim(),
      isSystem: false,
      userCount: 0,
      permissionIds: [...payload.permissionIds],
    }
    db.roles.push(role)
    syncAccessCounts()
    return structuredClone(role)
  },

  async updateRole(id: string, payload: StaffRolePayload): Promise<StaffRole> {
    await wait()
    const current = requireFound(db.roles.find((item) => item.id === id))
    if (!payload.name.trim()) throw new SettingsValidationError({ name: 'El nombre del rol es obligatorio.' })
    if (db.roles.some((item) => item.id !== id && item.name.toLowerCase() === payload.name.trim().toLowerCase())) {
      throw new SettingsValidationError({ name: 'Ya existe un rol con este nombre.' })
    }
    if (payload.permissionIds.length < 1) {
      throw new SettingsValidationError({ permissionIds: 'Asigna al menos un permiso.' })
    }
    Object.assign(current, {
      name: payload.name.trim(),
      description: payload.description.trim(),
      permissionIds: [...payload.permissionIds],
    })
    syncAccessCounts()
    return structuredClone(current)
  },

  async deleteRole(id: string): Promise<void> {
    await wait()
    const current = requireFound(db.roles.find((item) => item.id === id))
    if ((SYSTEM_ROLE_SLUGS as readonly string[]).includes(current.slug)) {
      throw new SettingsValidationError({ id: 'No se puede eliminar un rol del sistema.' })
    }
    if (db.users.some((user) => user.roleIds.includes(id))) {
      throw new SettingsValidationError({ id: 'No se puede eliminar: hay usuarios asignados a este rol.' })
    }
    db.roles = db.roles.filter((item) => item.id !== id)
    syncAccessCounts()
  },

  async listPermissions(): Promise<StaffPermission[]> {
    await wait()
    syncAccessCounts()
    return structuredClone(db.permissions)
  },
}
