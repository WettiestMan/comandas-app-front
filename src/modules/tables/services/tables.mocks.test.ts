import { beforeEach, describe, expect, it } from 'vitest'
import { resetSettingsMocks } from '@/modules/settings/services/settings.mocks'
import { resetTablesMocks, tablesMockRepository } from '@/modules/tables/services/tables.mocks'

describe('tables operational mock', () => {
  beforeEach(() => {
    resetSettingsMocks()
    resetTablesMocks()
  })

  it('discards an unused secondary account', async () => {
    const tables = await tablesMockRepository.listTables()
    const free = tables.find((table) => table.status === 'AVAILABLE')
    if (!free) throw new Error('expected a free table')

    const opened = await tablesMockRepository.openTable({
      tableId: free.id,
      dinerCount: 2,
      waiterId: 'waiter-1',
      waiterName: 'Juan Pérez',
      notes: '',
      serviceMode: 'AS_READY',
    })
    if (!opened.session) throw new Error('expected session')

    const extra = await tablesMockRepository.createAccount({
      sessionId: opened.session.id,
      name: 'Cuenta temporal',
      dinerCount: 1,
    })
    const general = await tablesMockRepository.discardAccount(extra.id)
    const service = await tablesMockRepository.getService(free.id)

    expect(general.isGeneral).toBe(true)
    expect(service.accounts.some((account) => account.id === extra.id)).toBe(false)
  })

  it(
    'opens a free table, creates a general account and sends a command',
    async () => {
    const tables = await tablesMockRepository.listTables()
    const free = tables.find((table) => table.status === 'AVAILABLE')
    expect(free).toBeTruthy()
    if (!free) {
      throw new Error('expected a free table')
    }

    const opened = await tablesMockRepository.openTable({
      tableId: free.id,
      dinerCount: 2,
      waiterId: 'waiter-1',
            waiterName: 'Juan Pérez',
            notes: 'Terraza',
            serviceMode: 'COORDINATED',
          })

    expect(opened.table.status).toBe('OCCUPIED')
    expect(opened.accounts.some((account) => account.isGeneral)).toBe(true)
    const session = opened.session
    expect(session).toBeTruthy()
    if (!session) {
      throw new Error('expected session')
    }

    const extra = await tablesMockRepository.createAccount({
      sessionId: session.id,
      name: 'Pareja',
      dinerCount: 2,
    })
    expect(extra.name).toBe('Pareja')

    const draft = await tablesMockRepository.getOrCreateDraft(session.id)
    const catalog = await tablesMockRepository.getCatalog()
    const drink = catalog.products.find((product) => product.modifierGroupIds.length === 0)
    expect(drink).toBeTruthy()
    if (!drink) {
      throw new Error('expected a simple product')
    }

    await tablesMockRepository.addItem({
      orderId: draft.id,
      accountId: extra.id,
      productId: drink.id,
      quantity: 2,
      modifiers: [],
      removedIngredients: [],
      allergenIds: [],
    })

    const sent = await tablesMockRepository.sendOrder(draft.id)
    expect(sent.status).toBe('SENT')
    expect(sent.items[0]?.status).toBe('PENDING')
    expect(sent.items[0]?.kitchenAreaName.length).toBeGreaterThan(0)

    const methods = await tablesMockRepository.listPaymentMethods()
    const cash = methods.find((method) => method.allowsChange) ?? methods[0]
    expect(cash).toBeTruthy()
    if (!cash) {
      throw new Error('expected a payment method')
    }

    const afterSend = await tablesMockRepository.getService(free.id)
    const account = afterSend.accounts.find((item) => item.id === extra.id)
    expect(account?.pendingBalance).toBeGreaterThan(0)
    if (!account) {
      throw new Error('expected account')
    }

    await tablesMockRepository.registerPayments({
      accountId: account.id,
      lines: [{ paymentMethodId: cash.id, amount: account.pendingBalance / 2 }],
    })
    const partial = await tablesMockRepository.getService(free.id)
    expect(partial.accounts.find((item) => item.id === account.id)?.status).toBe('PARTIALLY_PAID')

    const pending = partial.accounts.find((item) => item.id === account.id)?.pendingBalance ?? 0
    await tablesMockRepository.registerPayments({
      accountId: account.id,
      lines: [{ paymentMethodId: cash.id, amount: pending }],
    })

    const paid = await tablesMockRepository.getService(free.id)
    expect(paid.accounts.find((item) => item.id === extra.id)?.status).toBe('PAID')

    const general = paid.accounts.find((item) => item.isGeneral)
    if (general && general.pendingBalance > 0) {
      await tablesMockRepository.registerPayments({
        accountId: general.id,
        lines: [{ paymentMethodId: cash.id, amount: general.pendingBalance }],
      })
    }

    const closed = await tablesMockRepository.closeTable(free.id)
    expect(closed.table.status).toBe('AVAILABLE')
    expect(closed.session.status).toBe('CLOSED')
  },
  20_000,
)

  it('moves part of a line to a new account and recalculates both summaries', async () => {
    const tables = await tablesMockRepository.listTables()
    const free = tables.find((table) => table.status === 'AVAILABLE')
    expect(free).toBeTruthy()
    if (!free) throw new Error('expected a free table')

    const opened = await tablesMockRepository.openTable({
      tableId: free.id,
      dinerCount: 2,
      waiterId: 'waiter-1',
      waiterName: 'Juan Pérez',
      notes: '',
      serviceMode: 'AS_READY',
    })
    const session = opened.session
    expect(session).toBeTruthy()
    if (!session) throw new Error('expected session')
    const general = opened.accounts.find((account) => account.isGeneral)
    expect(general).toBeTruthy()
    if (!general) throw new Error('expected general account')

    const extra = await tablesMockRepository.createAccount({
      sessionId: session.id,
      name: 'Cuenta 2',
      dinerCount: 1,
    })
    const draft = await tablesMockRepository.getOrCreateDraft(session.id)
    const catalog = await tablesMockRepository.getCatalog()
    const drink = catalog.products.find((product) => product.modifierGroupIds.length === 0)
    expect(drink).toBeTruthy()
    if (!drink) throw new Error('expected a simple product')

    await tablesMockRepository.addItem({
      orderId: draft.id,
      accountId: general.id,
      productId: drink.id,
      quantity: 2,
      modifiers: [],
      removedIngredients: [],
      allergenIds: [],
    })
    await tablesMockRepository.sendOrder(draft.id)
    await tablesMockRepository.moveItem(
      (await tablesMockRepository.getService(free.id)).orders[0]?.items[0]?.id as string,
      extra.id,
      1,
    )

    const after = await tablesMockRepository.getService(free.id)
    const source = after.accounts.find((account) => account.id === general.id)
    const target = after.accounts.find((account) => account.id === extra.id)
    expect(target?.pendingBalance).toBeGreaterThan(0)
    expect(source?.pendingBalance).toBeGreaterThan(0)
    expect(target?.pendingBalance).toBe(source?.pendingBalance)
    expect(after.allocations.filter((row) => row.accountId === extra.id).reduce((sum, row) => sum + row.quantity, 0)).toBe(1)
  })

  it('freezes an individual delivery mode on the sent command without changing the table default', async () => {
    const tables = await tablesMockRepository.listTables()
    const free = tables.find((table) => table.status === 'AVAILABLE')
    expect(free).toBeTruthy()
    if (!free) {
      throw new Error('expected a free table')
    }

    const opened = await tablesMockRepository.openTable({
      tableId: free.id,
      dinerCount: 2,
      waiterId: 'waiter-1',
      waiterName: 'Juan Pérez',
      serviceMode: 'COORDINATED',
    })
    const session = opened.session
    const account = opened.accounts.find((item) => item.isGeneral)
    expect(session && account).toBeTruthy()
    if (!session || !account) {
      throw new Error('expected session')
    }

    const catalog = await tablesMockRepository.getCatalog()
    const drink = catalog.products.find((product) => product.modifierGroupIds.length === 0)
    expect(drink).toBeTruthy()
    if (!drink) {
      throw new Error('expected a simple product')
    }

    const draft = await tablesMockRepository.getOrCreateDraft(session.id)
    expect(draft.serviceMode).toBeNull()
    await tablesMockRepository.addItem({
      orderId: draft.id,
      accountId: account.id,
      productId: drink.id,
      quantity: 1,
      modifiers: [],
      removedIngredients: [],
      allergenIds: [],
    })
    await tablesMockRepository.updateDraft(draft.id, { serviceMode: 'AS_READY' })
    const sent = await tablesMockRepository.sendOrder(draft.id)
    expect(sent.serviceMode).toBe('AS_READY')
    expect(sent.items[0]?.serviceMode).toBe('AS_READY')

    const afterSend = await tablesMockRepository.getService(free.id)
    expect(afterSend.session?.serviceMode).toBe('COORDINATED')
    const nextDraft = await tablesMockRepository.getOrCreateDraft(session.id)
    expect(nextDraft.id).not.toBe(draft.id)
    expect(nextDraft.serviceMode).toBeNull()
  })
})
