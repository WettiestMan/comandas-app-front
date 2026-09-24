import { beforeEach, describe, expect, it } from 'vitest'
import { resetSettingsMocks, settingsMockRepository } from '@/modules/settings/services/settings.mocks'
import { mapBranch, mapRestaurant } from '@/modules/settings/services/settings.service'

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
    expect(created.sku).toMatch(/^PLT-\d+$/)

    const list = await settingsMockRepository.listDishes({ search: 'Gallina', page: 1, pageSize: 10 })
    expect(list.items.some((item) => item.id === created.id)).toBe(true)
    expect(list.total).toBeGreaterThan(0)
  })

  it('associates recipe supplies to a dish and derives the recipe count', async () => {
    const created = await settingsMockRepository.createDish({
      name: 'Causa de Atún',
      slug: '',
      category: 'Entradas y Piques',
      kitchenAreaId: 'area-cold',
      salePrice: 22,
      cost: 7,
      timeMinutes: 10,
      sku: 'ENT-100',
      description: '',
      modifiers: [],
      allergens: [],
      recipeItems: [
        { supplyId: 'sup-8', quantity: 0.25 },
        { supplyId: 'sup-4', quantity: 1 },
      ],
    })

    expect(created.recipeItemCount).toBe(2)
    expect(created.recipeItems).toHaveLength(2)

    const detail = await settingsMockRepository.getDish(created.id)
    expect(detail.recipeItems.map((item) => item.supplyId)).toEqual(['sup-8', 'sup-4'])

    const listed = await settingsMockRepository.listDishes({ search: 'Causa de Atún', page: 1, pageSize: 10 })
    expect(listed.items[0]?.recipeItemCount).toBe(2)

    await expect(
      settingsMockRepository.createDish({
        name: 'Receta inválida',
        slug: '',
        category: 'Entradas y Piques',
        kitchenAreaId: 'area-cold',
        salePrice: 10,
        cost: 1,
        timeMinutes: 5,
        sku: '',
        description: '',
        modifiers: [],
        allergens: [],
        recipeItems: [
          { supplyId: 'sup-8', quantity: 0.1 },
          { supplyId: 'sup-8', quantity: 0.2 },
        ],
      }),
    ).rejects.toMatchObject({ fields: { 'recipeItems.1.supplyId': expect.any(String) } })
  })

  it('auto-generates correlative supply codes', async () => {
    const created = await settingsMockRepository.createSupply({
      name: 'Ají Amarillo',
      category: 'Abarrotes y Condimentos',
      unit: 'kg',
      currentStock: 8,
      minStock: 2,
      avgCost: 9.5,
      warehouseId: 'wh-central',
    })

    expect(created.code).toMatch(/^INS-\d+$/)
    expect(created.code).not.toBe('INS-007')
  })

  it('creates a salon table and rejects duplicate names', async () => {
    const created = await settingsMockRepository.createTable({
      name: 'M-20',
      zoneId: 'zone-1',
      seats: 4,
      shape: 'square',
      posX: 5,
      posY: 1,
      isActive: true,
    })

    expect(created.id).toMatch(/^tbl-/)
    expect(created.name).toBe('M-20')

    const list = await settingsMockRepository.listTables()
    expect(list.some((item) => item.id === created.id)).toBe(true)

    await expect(
      settingsMockRepository.createTable({
        name: 'm-20',
        zoneId: 'zone-1',
        seats: 2,
        shape: 'round',
        posX: 6,
        posY: 1,
        isActive: true,
      }),
    ).rejects.toMatchObject({ fields: { name: expect.any(String) } })
  })

  it('rejects deleting a zone that still has tables', async () => {
    await expect(settingsMockRepository.deleteZone('zone-1')).rejects.toMatchObject({
      fields: { id: expect.any(String) },
    })
  })

  it('toggles payment method persistence in session', async () => {
    const methods = await settingsMockRepository.listPaymentMethods()
    const plin = methods.find((item) => item.name.includes('Plin'))
    expect(plin?.isActive).toBe(false)
    if (!plin) {
      throw new Error('expected Plin seed')
    }

    const updated = await settingsMockRepository.updatePaymentMethod(plin.id, { ...plin, isActive: true })
    expect(updated.isActive).toBe(true)
    const again = await settingsMockRepository.listPaymentMethods()
    expect(again.find((item) => item.id === plin.id)?.isActive).toBe(true)
  })

  it('creates a user with a role and assigns permissions to a new role', async () => {
    const roles = await settingsMockRepository.listRoles()
    const mesero = roles.find((item) => item.slug === 'mesero')
    expect(mesero).toBeTruthy()
    if (!mesero) throw new Error('expected mesero role')

    const created = await settingsMockRepository.createUser({
      name: 'Lucia Mesa',
      email: 'lucia@restaurante.com',
      password: 'password1',
      isActive: true,
      roleIds: [mesero.id],
    })
    expect(created.roles[0]?.name).toBe('Mesero')

    const permissions = await settingsMockRepository.listPermissions()
    const kds = permissions.filter((item) => item.group === 'Cocina').map((item) => item.id)
    const role = await settingsMockRepository.createRole({
      name: 'KDS Extra',
      description: 'Solo cocina',
      permissionIds: kds,
    })
    expect(role.code).toBe('KDS-EXTRA')
    expect(role.isSystem).toBe(false)

    await expect(settingsMockRepository.deleteRole(mesero.id)).rejects.toMatchObject({
      fields: { id: expect.any(String) },
    })
  })
})

describe('settings API mappers', () => {
  it('maps a Laravel branch so the sede form can round-trip', () => {
    const branch = mapBranch({
      id: 1,
      code: 'SED-0001',
      name: 'Sede Principal Miraflores',
      address: 'Av. Larco 789, Miraflores',
      is_primary: true,
      zone_count: 2,
      warehouse_count: 3,
    })

    expect(branch).toEqual({
      id: '1',
      name: 'Sede Principal Miraflores',
      address: 'Av. Larco 789, Miraflores',
      isPrimary: true,
      zoneCount: 2,
      warehouseCount: 3,
    })
  })

  it('maps restaurant snake_case fields used by the same settings screen', () => {
    const restaurant = mapRestaurant({
      id: '9',
      commercial_name: 'Sabores del Perú',
      legal_name: 'Sabores S.A.C.',
      tax_id: '20601234567',
      phone: '999',
      email: 'contacto@saboresdelperu.pe',
      address: 'Av. Larco 789',
      currency: 'PEN',
      currency_symbol: 'S/',
      timezone: 'America/Lima',
      service_charge_percent: 10,
      apply_service_charge_to_all_accounts: true,
    })

    expect(restaurant.commercialName).toBe('Sabores del Perú')
    expect(restaurant.serviceChargePercent).toBe(10)
    expect(restaurant.applyServiceChargeToAllAccounts).toBe(true)
  })
})
