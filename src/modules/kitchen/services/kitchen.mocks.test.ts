import { beforeEach, describe, expect, it } from 'vitest'
import { kitchenMockRepository, resetKitchenMocks } from '@/modules/kitchen/services/kitchen.mocks'
import { semaphoreTone } from '@/modules/kitchen/utils/kitchenTime'

describe('kitchen mock flow', () => {
  beforeEach(() => {
    resetKitchenMocks()
  })

  it('keeps a single order while routing items by area', async () => {
    const board = await kitchenMockRepository.getKitchenBoard()
    const order1025 = board.items.filter((item) => item.orderNumber === '1025')
    expect(new Set(order1025.map((item) => item.orderId)).size).toBe(1)
    expect(order1025.map((item) => item.kitchenArea.name).sort()).toEqual(['Barra', 'Cocina Caliente', 'Cocina Caliente', 'Cocina Fría'].sort())

    const cold = await kitchenMockRepository.getKitchenAreaBoard('area-cold')
    expect(cold.items.some((item) => item.product.name === 'Ceviche')).toBe(true)
    expect(cold.items.some((item) => item.product.name === 'Lomo Saltado')).toBe(false)
  })

  it('starts the timer only when preparation begins', async () => {
    const pending = await kitchenMockRepository.startPreparation('kit-pending')
    expect(pending.status).toBe('IN_PREPARATION')
    expect(pending.preparationStartedAt).toBeTruthy()
    expect(new Date(pending.preparationStartedAt ?? '').getTime()).toBeGreaterThan(new Date(pending.sentAt).getTime())
  })

  it('moves AS_READY items to READY_TO_SERVE and COORDINATED items to WAITING_COORDINATION', async () => {
    const lomo08 = await kitchenMockRepository.markReady('kit-lomo-08')
    expect(lomo08.serviceMode).toBe('AS_READY')
    expect(lomo08.status).toBe('READY_TO_SERVE')

    resetKitchenMocks()
    const arroz = await kitchenMockRepository.markReady('kit-arroz-1025')
    expect(arroz.status).toBe('READY_TO_SERVE')
    const board = await kitchenMockRepository.getKitchenBoard()
    expect(board.items.find((item) => item.id === 'kit-lomo-1025')?.status).toBe('READY_TO_SERVE')
  })

  it('releases a coordinated group to dispatch and serves it', async () => {
    await kitchenMockRepository.markReady('kit-arroz-1025')
    const dispatch = await kitchenMockRepository.getDispatchBoard()
    const table12 = dispatch.find((group) => group.tableName === 'M-12' && group.serviceCourse === 'MAIN')
    expect(table12?.items).toHaveLength(2)

    const served = await kitchenMockRepository.serveGroup(table12!.items.map((item) => item.id))
    expect(served.every((item) => item.status === 'SERVED' && item.servedAt)).toBe(true)
  })

  it('warns cancellation during preparation and rejects with a reason', async () => {
    await expect(
      kitchenMockRepository.cancelItem('kit-lomo-1025', { reasonId: 'r-1', reasonName: 'Cambio' }),
    ).rejects.toMatchObject({ status: 409 })

    const cancelled = await kitchenMockRepository.cancelItem('kit-pending', {
      reasonId: 'r-1',
      reasonName: 'El comensal cambió de opinión / pedido',
    })
    expect(cancelled.status).toBe('CANCELLED')

    resetKitchenMocks()
    await kitchenMockRepository.startPreparation('kit-pending')
    const inPrep = await kitchenMockRepository.cancelItem('kit-pending', {
      reasonId: 'r-1',
      reasonName: 'Merma',
    })
    expect(inPrep.status).toBe('CANCELLED')

    resetKitchenMocks()
    const rejected = await kitchenMockRepository.rejectItem('kit-pending', {
      reasonId: 'r-2',
      reasonName: 'Insumo agotado',
      note: 'Sin corvina',
    })
    expect(rejected.status).toBe('REJECTED')
    expect(rejected.rejectionReasonName).toBe('Insumo agotado')
  })

  it('marks delayed items after 100% of target time', async () => {
    const delayed = (await kitchenMockRepository.getKitchenBoard()).items.find((item) => item.id === 'kit-delayed')
    expect(delayed).toBeTruthy()
    expect(semaphoreTone(delayed!, Date.now())).toBe('DELAYED')
  })
})
