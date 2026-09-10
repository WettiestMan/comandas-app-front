import { beforeEach, describe, expect, it } from 'vitest'
import { resetSettingsMocks, settingsMockRepository } from '@/modules/settings/services/settings.mocks'

describe('settings mock repository', () => {
  beforeEach(() => {
    resetSettingsMocks()
  })

  it('creates a dish and lists it in search results', async () => {
    const created = await settingsMockRepository.createDish({
      name: 'Ají de Gallina',
      slug: '',
      category: 'Platos Fuertes / Fondos',
      kitchenAreaId: 'area-hot',
      salePrice: 32,
      cost: 12,
      timeMinutes: 18,
      sku: 'PLT-100',
      description: '',
      modifiers: [],
      allergens: [],
    })

    expect(created.id).toMatch(/^dish-/)
    expect(created.slug).toBe('aji-de-gallina')

    const list = await settingsMockRepository.listDishes({ search: 'Gallina', page: 1, pageSize: 10 })
    expect(list.items.some((item) => item.id === created.id)).toBe(true)
    expect(list.total).toBeGreaterThan(0)
  })

  it('rejects duplicate supply codes', async () => {
    await expect(
      settingsMockRepository.createSupply({
        code: 'INS-007',
        name: 'Arroz duplicado',
        category: 'Abarrotes y Condimentos',
        unit: 'kg',
        currentStock: 1,
        minStock: 1,
        avgCost: 1,
        warehouseId: 'wh-central',
      }),
    ).rejects.toMatchObject({ fields: { code: expect.any(String) } })
  })

  it('toggles payment method persistence in session', async () => {
    const methods = await settingsMockRepository.listPaymentMethods()
    const plin = methods.find((item) => item.code === 'PLIN')
    expect(plin?.isActive).toBe(false)
    if (!plin) {
      throw new Error('expected PLIN seed')
    }

    const updated = await settingsMockRepository.updatePaymentMethod(plin.id, { ...plin, isActive: true })
    expect(updated.isActive).toBe(true)
    const again = await settingsMockRepository.listPaymentMethods()
    expect(again.find((item) => item.id === plin.id)?.isActive).toBe(true)
  })
})
