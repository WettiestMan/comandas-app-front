import { zodResolver } from '@hookform/resolvers/zod'
import type { FieldValues, Resolver } from 'react-hook-form'
import { z } from 'zod'
import {
  DISH_ALLERGENS,
  DISH_CATEGORIES,
  DISH_MODIFIERS,
  DISH_SERVICE_COURSES,
  SUPPLY_CATEGORIES,
} from '@/modules/settings/types/settings.types'

export function settingsResolver<T extends FieldValues>(schema: z.ZodTypeAny): Resolver<T> {
  return zodResolver(schema as never) as unknown as Resolver<T>
}

export const restaurantSchema = z.object({
  commercialName: z.string().min(1, 'El nombre comercial es obligatorio'),
  legalName: z.string().min(1, 'La razón social es obligatoria'),
  taxId: z.string().min(8, 'Ingresa un RUC / ID fiscal válido'),
  phone: z.string().min(1, 'El teléfono es obligatorio'),
  email: z.email('Ingresa un correo válido'),
  address: z.string().min(1, 'La dirección es obligatoria'),
  currency: z.string().min(1, 'La moneda es obligatoria'),
  currencySymbol: z.string().min(1, 'El símbolo es obligatorio'),
  timezone: z.string().min(1, 'La zona horaria es obligatoria'),
  serviceChargePercent: z.coerce.number().min(0, 'Mínimo 0').max(100, 'Máximo 100'),
  applyServiceChargeToAllAccounts: z.boolean(),
})

export type RestaurantFormValues = z.infer<typeof restaurantSchema>

export const branchSchema = z.object({
  name: z.string().min(1, 'El nombre de la sede es obligatorio'),
  address: z.string().min(1, 'La dirección es obligatoria'),
  isPrimary: z.boolean(),
})

export type BranchFormValues = z.infer<typeof branchSchema>

export const kitchenAreaSchema = z.object({
  name: z.string().min(1, 'El nombre del área es obligatorio'),
  slug: z.string(),
  description: z.string(),
  icon: z.string().min(1, 'Selecciona un icono'),
  color: z.enum(['red', 'blue', 'green', 'orange', 'purple', 'amber']),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
  targetTimeMinutes: z.coerce.number().min(1, 'El tiempo objetivo debe ser mayor a 0'),
  warningPercent: z.coerce.number().min(0).max(100),
  delayPercent: z.coerce.number().min(0).max(200),
})

export type KitchenAreaFormValues = z.infer<typeof kitchenAreaSchema>

export const dishRecipeItemSchema = z.object({
  supplyId: z.string().min(1, 'Selecciona un insumo'),
  quantity: z.coerce.number().positive('La cantidad debe ser mayor a 0'),
})

export const dishSchema = z.object({
  name: z.string().min(1, 'El nombre del plato es obligatorio'),
  slug: z.string(),
  category: z.enum(DISH_CATEGORIES),
  kitchenAreaId: z.string().min(1, 'Selecciona un área de cocina'),
  serviceCourse: z.enum(DISH_SERVICE_COURSES),
  salePrice: z.coerce.number().min(0, 'El precio no puede ser negativo'),
  cost: z.coerce.number().min(0, 'El costo no puede ser negativo'),
  timeMinutes: z.coerce.number().min(1, 'El tiempo debe ser mayor a 0'),
  sku: z.string().optional(),
  description: z.string(),
  modifiers: z.array(z.enum(DISH_MODIFIERS)),
  allergens: z.array(z.enum(DISH_ALLERGENS)),
  recipeItems: z.array(dishRecipeItemSchema),
})

export type DishFormValues = z.infer<typeof dishSchema>

export const supplySchema = z.object({
  code: z.string().optional(),
  name: z.string().min(1, 'El nombre del insumo es obligatorio'),
  category: z.enum(SUPPLY_CATEGORIES),
  unit: z.enum(['kg', 'L', 'und']),
  currentStock: z.coerce.number().min(0, 'El stock no puede ser negativo'),
  minStock: z.coerce.number().min(0, 'El stock mínimo no puede ser negativo'),
  avgCost: z.coerce.number().min(0, 'El costo no puede ser negativo'),
  warehouseId: z.string().min(1, 'Selecciona un almacén'),
})

export type SupplyFormValues = z.infer<typeof supplySchema>

export const warehouseSchema = z.object({
  name: z.string().min(1, 'El nombre del almacén es obligatorio'),
  description: z.string(),
  type: z.enum(['GENERAL', 'COCINA', 'BAR']),
})

export type WarehouseFormValues = z.infer<typeof warehouseSchema>

export const paymentMethodSchema = z.object({
  code: z.string().optional(),
  name: z.string().min(1, 'El nombre es obligatorio'),
  description: z.string(),
  requiresReference: z.boolean(),
  allowsChange: z.boolean(),
  isActive: z.boolean(),
})

export type PaymentMethodFormValues = z.infer<typeof paymentMethodSchema>

export const taxSchema = z.object({
  igvPercent: z.coerce.number().min(0).max(100),
  includeTaxInPrices: z.boolean(),
  invoicePrefix: z.string().min(1, 'El prefijo de comprobante es obligatorio'),
})

export type TaxFormValues = z.infer<typeof taxSchema>

export const reasonSchema = z.object({
  kind: z.enum(['cancellation', 'waste']),
  code: z.string().optional(),
  name: z.string().min(1, 'El nombre es obligatorio'),
  description: z.string(),
  requiresNote: z.boolean(),
  isActive: z.boolean(),
})

export type ReasonFormValues = z.infer<typeof reasonSchema>

export const orderStatusSchema = z.object({
  name: z.string().min(1, 'El nombre del estado es obligatorio'),
  color: z.enum(['blue', 'orange', 'green', 'slate', 'red', 'purple']),
  isVisible: z.boolean(),
})

export type OrderStatusFormValues = z.infer<typeof orderStatusSchema>

export const generalSchema = z.object({
  systemOnline: z.boolean(),
  autoPrintKitchenTickets: z.boolean(),
  requireWaiterConfirmation: z.boolean(),
  allowNegativeStock: z.boolean(),
  defaultPrepTimeMinutes: z.coerce.number().min(1, 'El tiempo por defecto debe ser mayor a 0'),
  defaultServiceMode: z.enum(['AS_READY', 'COORDINATED']),
  allowChangeServiceModeOnOpen: z.boolean(),
  semaphoreWarningPercent: z.coerce.number().min(1).max(100),
  semaphoreDelayPercent: z.coerce.number().min(1).max(200),
  coordinationToleranceMinutes: z.coerce.number().min(0).max(60),
})

export type GeneralFormValues = z.infer<typeof generalSchema>

export const zoneSchema = z.object({
  name: z.string().min(1, 'El nombre del ambiente es obligatorio'),
  description: z.string(),
  isActive: z.boolean(),
})

export type ZoneFormValues = z.infer<typeof zoneSchema>

export const floorTableSchema = z.object({
  name: z.string().min(1, 'El nombre de la mesa es obligatorio'),
  zoneId: z.string().min(1, 'Selecciona un ambiente'),
  seats: z.coerce.number().min(1, 'La mesa debe tener al menos 1 asiento'),
  shape: z.enum(['square', 'round']),
  posX: z.coerce.number().min(1).max(8),
  posY: z.coerce.number().min(1).max(8),
  isActive: z.boolean(),
})

export type FloorTableFormValues = z.infer<typeof floorTableSchema>

export const salonTableSchema = z.object({
  name: z.string().min(1, 'El nombre de la mesa es obligatorio'),
  zoneId: z.string().min(1, 'Selecciona un ambiente'),
  seats: z.coerce
    .number()
    .int('La capacidad debe ser un número entero')
    .min(1, 'La mesa debe tener al menos 1 asiento')
    .max(20, 'Máximo 20 asientos'),
  shape: z.enum(['square', 'round']),
  isActive: z.boolean(),
})

export type SalonTableFormValues = z.infer<typeof salonTableSchema>

export const scheduleDaySchema = z.object({
  weekday: z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
  ]),
  label: z.string(),
  isOpen: z.boolean(),
  openTime: z.string().min(1),
  closeTime: z.string().min(1),
})

export const scheduleSchema = z.object({
  days: z.array(scheduleDaySchema),
})

export type ScheduleFormValues = z.infer<typeof scheduleSchema>

export const staffUserSchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio'),
  email: z.email('Ingresa un correo válido'),
  password: z.string(),
  isActive: z.boolean(),
  roleIds: z.array(z.string()).min(1, 'Selecciona al menos un rol'),
})

export type StaffUserFormValues = z.infer<typeof staffUserSchema>

export const staffRoleSchema = z.object({
  name: z.string().min(1, 'El nombre del rol es obligatorio'),
  description: z.string(),
  permissionIds: z.array(z.string()).min(1, 'Asigna al menos un permiso'),
})

export type StaffRoleFormValues = z.infer<typeof staffRoleSchema>
