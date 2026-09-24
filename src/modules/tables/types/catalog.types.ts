export interface ProductCategory {
  id: string
  name: string
  shortName: string
}

export interface ProductModifierOption {
  id: string
  name: string
  priceDelta: number
}

export interface ProductModifierGroup {
  id: string
  name: string
  dishModifierName: string
  selection: 'single' | 'multiple'
  required: boolean
  maxSelect: number | null
  options: ProductModifierOption[]
}

export interface Allergen {
  id: string
  code: string
  name: string
  containsLabel: string
}

export interface KitchenAreaRef {
  id: string
  name: string
  color: string
  targetTimeMinutes: number
}

export interface Product {
  id: string
  name: string
  description: string
  price: number
  categoryId: string
  categoryName: string
  kitchenAreaId: string
  kitchenAreaName: string
  kitchenAreaColor: string
  imageUrl: string | null
  available: boolean
  timeMinutes: number
  allergenIds: string[]
  modifierGroupIds: string[]
}

export interface ProductCatalog {
  products: Product[]
  categories: ProductCategory[]
  modifierGroups: ProductModifierGroup[]
  allergens: Allergen[]
  kitchenAreas: KitchenAreaRef[]
}
