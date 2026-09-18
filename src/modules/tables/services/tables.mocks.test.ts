import { beforeEach, describe, expect, it } from 'vitest'
import { resetSettingsMocks } from '@/modules/settings/services/settings.mocks'
import { resetTablesMocks, tablesMockRepository } from '@/modules/tables/services/tables.mocks'

describe('tables operational mock', () => {
  beforeEach(() => {
    resetSettingsMocks()
    resetTablesMocks()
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
})
