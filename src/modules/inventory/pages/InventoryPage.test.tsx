import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PERMISSIONS } from '@/constants/permissions'
import { InventoryPage } from '@/modules/inventory/pages/InventoryPage'
import type * as InventoryServiceModule from '@/modules/inventory/services/inventory.service'
import { useAuthStore } from '@/store/auth.store'

vi.mock('@/modules/inventory/services/inventory.service', async () => {
  const actual = await vi.importActual<typeof InventoryServiceModule>(
    '@/modules/inventory/services/inventory.service',
  )
  return {
    ...actual,
    inventoryService: {
      stock: async () => ({
        items: [
          {
            id: '1',
            code: 'INS-0001',
            name: 'Lomo Fino de Res',
            category: 'Carnes y Aves',
            unit: 'kg',
            stockRegistered: 22.4,
            minStock: 5,
            averageCost: 42,
            level: 'above',
            levelLabel: 'Sobre mínimo',
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
        asOf: '2026-09-20T16:00:00.000Z',
      }),
      kardex: async () => ({
        items: [
          {
            id: '9',
            occurredAt: '2026-09-20T16:00:00.000Z',
            ingredientId: '1',
            ingredientCode: 'INS-0001',
            ingredientName: 'Lomo Fino de Res',
            type: 'OUT',
            reason: 'CONSUMPTION',
            reasonLabel: 'Consumo de preparación',
            quantity: -0.2,
            unit: 'kg',
            stockBefore: 22.6,
            stockAfter: 22.4,
            unitCost: 42,
            totalCost: 8.4,
            userId: '1',
            userName: 'Admin',
            document: 'Preparación #22',
            notes: null,
            reversedMovementId: null,
            isReversed: false,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
        openingBalance: { quantity: 22.6, asOf: '2026-09-20', ingredientId: '1' },
      }),
      wastes: async () => ({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 1 }),
      reverse: async () => {
        throw new Error('not used')
      },
      meta: async () => ({
        categories: ['Carnes y Aves'],
        reasons: [{ value: 'CONSUMPTION', label: 'Consumo de preparación' }],
        wasteReasons: [{ id: '1', code: 'DET', name: 'Deterioro', requiresNote: false }],
        adjustmentReasons: [{ id: '2', code: 'COUNT_DIFF', name: 'Diferencia de conteo' }],
        suppliers: [{ id: '9', name: 'Distribuidora San Pedro' }],
        receiptOrigins: [{ value: 'PURCHASE', label: 'Compra' }],
        tracksLots: false,
        supportsAttachments: false,
        businessDate: '2026-10-02',
        ingredients: [{ id: '1', code: 'INS-0001', name: 'Lomo Fino de Res', unit: 'kg', stockCurrent: 22.4, averageCost: 42 }],
        consumptionSources: [],
        allowNegativeStock: false,
      }),
      registerWaste: async () => {
        throw new Error('not used')
      },
      registerReceipt: async () => {
        throw new Error('not used')
      },
      registerAdjustment: async () => {
        throw new Error('not used')
      },
    },
  }
})

function renderInventory(search = '') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/inventory${search}`]}>
        <InventoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('InventoryPage', () => {
  beforeEach(() => {
    useAuthStore.setState({
      permissions: [PERMISSIONS.INVENTARIO_VER, PERMISSIONS.INVENTARIO_MERMAS],
      roles: [{ id: 1, code: 'ADMIN', name: 'Administrador' }],
      user: { id: 1, name: 'Admin', email: 'admin@restaurante.com' },
      isAuthenticated: true,
    } as never)
  })

  it('shows registered stock and does not call it optimal', async () => {
    renderInventory()
    expect(await screen.findByText('Inventario y stock')).toBeInTheDocument()
    expect(await screen.findByText('Lomo Fino de Res')).toBeInTheDocument()
    expect(screen.getAllByText('Sobre mínimo').length).toBeGreaterThan(0)
    expect(screen.queryByText(/óptimo/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/datos de ejemplo/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Registrar merma/ })).toBeInTheDocument()
  })

  it('renders consumption movements with a readable label', async () => {
    renderInventory('?view=kardex')
    expect(await screen.findByText('Trazabilidad de movimientos')).toBeInTheDocument()
    expect((await screen.findAllByText('Consumo de preparación')).length).toBeGreaterThan(0)
  })

  it('shows the movement menu when the user can register receipts or adjustments', async () => {
    useAuthStore.setState({
      permissions: [PERMISSIONS.INVENTARIO_VER, PERMISSIONS.INVENTARIO_COMPRAS, PERMISSIONS.INVENTARIO_AJUSTAR],
      roles: [{ id: 1, code: 'ALMACEN', name: 'Almacén' }],
      user: { id: 1, name: 'Eduardo', email: 'almacen@restaurante.com' },
      isAuthenticated: true,
    } as never)
    renderInventory()
    expect(await screen.findByRole('button', { name: /Registrar movimiento/ })).toBeInTheDocument()
  })
})
