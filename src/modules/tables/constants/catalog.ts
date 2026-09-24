import type {
  Allergen,
  ProductModifierGroup,
} from '@/modules/tables/types/catalog.types'
import type { DishAllergen, DishModifier } from '@/modules/settings/types/settings.types'

export const CATALOG_ALLERGENS: Allergen[] = [
  { id: 'alg-gluten', code: 'GLUTEN', name: 'Gluten', containsLabel: 'trigo / gluten' },
  { id: 'alg-dairy', code: 'DAIRY', name: 'Lácteos', containsLabel: 'lácteos' },
  { id: 'alg-soy', code: 'SOY', name: 'Soya', containsLabel: 'salsa de soya' },
  { id: 'alg-peanut', code: 'PEANUT', name: 'Maní', containsLabel: 'maní / frutos secos' },
  { id: 'alg-shellfish', code: 'SHELLFISH', name: 'Mariscos', containsLabel: 'mariscos' },
  { id: 'alg-fish', code: 'FISH', name: 'Pescado', containsLabel: 'pescado' },
  { id: 'alg-egg', code: 'EGG', name: 'Huevo', containsLabel: 'huevo' },
]

export const DISH_ALLERGEN_TO_ID: Record<DishAllergen, string> = {
  'Wheat Gluten': 'alg-gluten',
  'Shell Mariscos': 'alg-shellfish',
  'Fish Pescado': 'alg-fish',
  'Milk Lácteos': 'alg-dairy',
  'Egg Huevo': 'alg-egg',
  'Nut Maní / Frutos Secos': 'alg-peanut',
  'Bean Soya': 'alg-soy',
}

export const ALLERGEN_SPANISH_BY_CODE: Record<string, string> = {
  GLUTEN: 'Gluten',
  DAIRY: 'Lácteos',
  SOY: 'Soya',
  PEANUT: 'Maní',
  SHELLFISH: 'Mariscos',
  FISH: 'Pescado',
  EGG: 'Huevo',
}

export const ALLERGEN_SPANISH_BY_LABEL: Record<string, string> = {
  'Wheat Gluten': 'Gluten',
  'Shell Mariscos': 'Mariscos',
  'Fish Pescado': 'Pescado',
  'Milk Lácteos': 'Lácteos',
  'Egg Huevo': 'Huevo',
  'Nut Maní / Frutos Secos': 'Maní',
  'Bean Soya': 'Soya',
}

export function spanishAllergenName(name: string, code?: string): string {
  const normalizedCode = code?.trim().toUpperCase() ?? ''
  if (normalizedCode && ALLERGEN_SPANISH_BY_CODE[normalizedCode]) {
    return ALLERGEN_SPANISH_BY_CODE[normalizedCode]
  }
  const trimmed = name.trim()
  if (ALLERGEN_SPANISH_BY_LABEL[trimmed]) {
    return ALLERGEN_SPANISH_BY_LABEL[trimmed]
  }
  const byCodeFromName = ALLERGEN_SPANISH_BY_CODE[trimmed.toUpperCase()]
  if (byCodeFromName) {
    return byCodeFromName
  }
  return trimmed
}

export const CATALOG_MODIFIER_GROUPS: ProductModifierGroup[] = [
  {
    id: 'mod-cooking',
    name: 'Término',
    dishModifierName: 'Término de Cocción',
    selection: 'single',
    required: true,
    maxSelect: 1,
    options: [
      { id: 'term-half', name: '1/2', priceDelta: 0 },
      { id: 'term-three-quarters', name: '3/4', priceDelta: 0 },
      { id: 'term-well', name: 'Bien cocido', priceDelta: 0 },
    ],
  },
  {
    id: 'mod-sides',
    name: 'Acompañamiento',
    dishModifierName: 'Acompañamiento Extra',
    selection: 'multiple',
    required: false,
    maxSelect: null,
    options: [
      { id: 'side-fries', name: 'Papas', priceDelta: 0 },
      { id: 'side-rice', name: 'Arroz', priceDelta: 0 },
      { id: 'side-salad', name: 'Ensalada', priceDelta: 4 },
    ],
  },
  {
    id: 'mod-restrictions',
    name: 'Eliminar ingredientes',
    dishModifierName: 'Restricciones de Ingredientes',
    selection: 'multiple',
    required: false,
    maxSelect: null,
    options: [
      { id: 'no-onion', name: 'Sin cebolla', priceDelta: 0 },
      { id: 'no-tomato', name: 'Sin tomate', priceDelta: 0 },
      { id: 'no-cilantro', name: 'Sin culantro', priceDelta: 0 },
    ],
  },
  {
    id: 'mod-spice',
    name: 'Nivel de picante',
    dishModifierName: 'Nivel de Picante',
    selection: 'single',
    required: false,
    maxSelect: 1,
    options: [
      { id: 'spice-mild', name: 'Suave', priceDelta: 0 },
      { id: 'spice-medium', name: 'Medio', priceDelta: 0 },
      { id: 'spice-hot', name: 'Picante', priceDelta: 0 },
    ],
  },
]

export const DISH_MODIFIER_TO_GROUP: Record<DishModifier, string> = {
  'Término de Cocción': 'mod-cooking',
  'Acompañamiento Extra': 'mod-sides',
  'Restricciones de Ingredientes': 'mod-restrictions',
  'Nivel de Picante': 'mod-spice',
}

export function isIngredientRestrictionGroup(group: ProductModifierGroup): boolean {
  return group.id === 'mod-restrictions' || group.dishModifierName === 'Restricciones de Ingredientes'
}

export const CATEGORY_SHORT_NAME: Record<string, string> = {
  'Platos Fuertes / Fondos': 'Fondos',
  'Entradas y Piques': 'Entradas',
  'Bebidas y Coctelería': 'Bebidas',
  Postres: 'Postres',
}

export const PRODUCT_IMAGES: Record<string, string> = {
  'dish-1': 'https://images.unsplash.com/photo-1598515214211-89d3c73b83dd?auto=format&fit=crop&w=640&q=80',
  'dish-2': 'https://images.unsplash.com/photo-1535399831218-d5bd36d1a6b3?auto=format&fit=crop&w=640&q=80',
  'dish-3': 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=640&q=80',
  'dish-4': 'https://images.unsplash.com/photo-1523677011781-c91d1bbe2f9d?auto=format&fit=crop&w=640&q=80',
  'dish-5': 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=640&q=80',
  'dish-6': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=640&q=80',
  'dish-7': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=640&q=80',
  'dish-8': 'https://images.unsplash.com/photo-1516684738274-2f28726a22d7?auto=format&fit=crop&w=640&q=80',
  'dish-9': 'https://images.unsplash.com/photo-1544145945-f90425316c8e?auto=format&fit=crop&w=640&q=80',
  'dish-10': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=640&q=80',
  'dish-11': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=640&q=80',
  'dish-12': 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=640&q=80',
}

export const SEED_WAITERS = [
  { id: 'waiter-1', name: 'Juan Pérez' },
  { id: 'waiter-2', name: 'María López' },
  { id: 'waiter-3', name: 'Carlos Ruiz' },
]
