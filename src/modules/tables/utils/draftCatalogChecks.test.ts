import { describe, expect, it } from 'vitest'
import { draftCatalogConflicts } from '@/modules/tables/utils/draftCatalogChecks'
import type { OrderItem, ProductCatalog } from '@/modules/tables/types'

function item(partial: Partial<OrderItem>): OrderItem {
  return {
    id: 'itm-1',
    orderId: 'ord-1',
    accountId: 'acc-1',
    productId: 'dish-1',
    productName: 'Ají de Gallina Norteño',
    productImageUrl: null,
    kitchenAreaId: 'area-hot',
    kitchenAreaName: 'Cocina Caliente',
    kitchenAreaColor: 'red',
    unitPrice: 36,
    quantity: 1,
    lineTotal: 36,
    modifiers: [],
    removedIngredients: [],
    allergenIds: [],
    allergenWarning: false,
    allergenAcknowledged: false,
    notes: '',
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
    ...partial,
  }
}

const catalog: ProductCatalog = {
  products: [
    {
      id: 'dish-1',
      name: 'Ají de Gallina Norteño',
      description: '',
      price: 36,
      categoryId: 'fondos',
      categoryName: 'Fondos',
      kitchenAreaId: 'area-hot',
      kitchenAreaName: 'Cocina Caliente',
      kitchenAreaColor: 'red',
      imageUrl: null,
      available: true,
      timeMinutes: 15,
      allergenIds: [],
      modifierGroupIds: [],
    },
  ],
  categories: [],
  modifierGroups: [],
  allergens: [],
  kitchenAreas: [],
}

const availableProduct = catalog.products[0]
if (!availableProduct) {
  throw new Error('expected catalog product')
}

describe('draftCatalogConflicts', () => {
  it('reports missing, unavailable and repriced products', () => {
    expect(draftCatalogConflicts([item({})], catalog)).toEqual([])
    expect(draftCatalogConflicts([item({ productId: 'gone' })], catalog)[0]).toMatch(/ya no está en el catálogo/)
    expect(draftCatalogConflicts([item({})], { ...catalog, products: [{ ...availableProduct, available: false }] })[0]).toMatch(
      /ya no está disponible/,
    )
    expect(draftCatalogConflicts([item({})], { ...catalog, products: [{ ...availableProduct, price: 40 }] })[0]).toMatch(/precio/)
  })
})
