import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ReportsPage } from '@/modules/reports/pages/ReportsPage'

const { overview } = vi.hoisted(() => {
  const kitchen = {
    prep: { available: false, minutes: null as number | null, sampleQuantity: 0, reason: 'No hay lotes con marcas de inicio y listo.' },
    handoff: { available: false, minutes: null as number | null, sampleQuantity: 0, reason: 'Sin marcas de tiempo de entrega.' },
    overTarget: { available: false, quantity: null as number | null, percent: null as number | null, sampleQuantity: 0, reason: 'Sin objetivo de preparación.' },
    areas: [] as { id: string | null; name: string; prepMinutes: number | null; handoffMinutes: number | null; sampleQuantity: number }[],
    areaOptions: [] as { id: string; name: string }[],
  }
  const wastes = { available: true, amount: 0, count: 0, notice: '', byReason: [], topIngredients: [], stockCount: 0, preparationCount: 0, percentOfSales: null as number | null }
  return {
    overview: {
      generatedAt: '2026-09-21T16:00:00.000Z',
      period: {
        preset: 'today' as const,
        timezone: 'America/Lima',
        from: '',
        to: '',
        previousFrom: '',
        previousTo: '',
        label: 'Lunes 21 de septiembre 2026',
        previousLabel: '',
        incomplete: true,
        incompleteReason: 'El día aún no termina. La comparación usa un intervalo equivalente inmediatamente anterior.',
        grain: 'hour' as const,
        compare: true,
      },
      restaurant: { currency: 'PEN', currencySymbol: 'S/', taxIncluded: true, taxPercent: 18 },
      recognition: {
        event: 'La venta se reconoce al primer pago.',
        amountBasis: 'Importes con impuestos incluidos.',
        ticketBasis: 'Una atención es la sesión de mesa.',
        collectedBasis: 'Pagos aplicados a esas mismas ventas.',
        receivedBasis: 'Pagos cobrados en el rango, incluidas ventas anteriores.',
      },
      kpis: {
        sales: { label: 'Ventas del período', description: 'Importe reconocido', value: 42, previousValue: 30, changePercent: 40, changeLabel: '+40% vs. período anterior equivalente' },
        collected: { label: 'Cobrado de esas ventas', description: 'Pagos aplicados', value: 42, previousValue: 30, changePercent: 40, changeLabel: '+40% vs. período anterior equivalente' },
        balance: { label: 'Saldo de esas ventas', description: 'Pendiente', value: 0, previousValue: 0, changePercent: null, changeLabel: 'Sin variación' },
        ticket: { label: 'Ticket por atención', description: '1 atención', value: 42, previousValue: 30, changePercent: 40, changeLabel: '+40% vs. período anterior equivalente', available: true, attendances: 1 },
      },
      series: [{ key: '2026-09-21 16:00', label: '16:00', amount: 42, attendances: 1 }],
      payments: {
        scope: 'selected_sales' as const,
        scopeLabel: 'Cobros de las ventas seleccionadas',
        total: 42,
        methods: [{ paymentMethodId: '1', code: 'CASH', name: 'Efectivo', amount: 42, sharePercent: 100, count: 1 }],
      },
      products: {
        items: [{ productId: '9', name: 'Lomo saltado', categoryId: '1', categoryName: 'Fondos', quantity: 1, amount: 42, sharePercent: 100, isOthers: false }],
        totalAmount: 42,
        totalQuantity: 1,
        categories: [{ id: '1', name: 'Fondos' }],
      },
      kitchen,
      stock: {
        current: true,
        notice: 'Este bloque muestra el stock actual. No cambia con el filtro histórico de ventas.',
        items: [{ id: '3', name: 'Filete de corvina', category: 'Pescados', stock: 0, minStock: 4, unit: 'kg', level: 'out' as const, levelLabel: 'Sin stock' }],
        outCount: 1,
        belowCount: 0,
      },
      wastes,
    },
  }
})

vi.mock('@/modules/reports/services/reports.service', () => ({
  reportsService: {
    overview: async () => overview,
    sales: async () => ({
      items: [{
        id: 'sale-1',
        saleNumber: 'V-0001',
        accountId: 'acc-1',
        accountName: 'Cuenta 1',
        sessionId: 'ses-1',
        tableId: 'table-1',
        tableName: 'Mesa 1',
        status: 'CLOSED',
        statusLabel: 'Cerrada',
        recognizedAt: '2026-09-21T16:00:00.000Z',
        subtotal: 42,
        taxAmount: 0,
        discountAmount: 0,
        total: 42,
        collected: 42,
        balance: 0,
      }],
      total: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      totalAmount: 42,
    }),
    payments: async () => ({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 1, totalAmount: 0, scopeLabel: 'Cobros de las ventas seleccionadas', methods: [] }),
    products: async () => ({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 1, totalAmount: 0, categories: [], sort: 'amount' }),
    kitchen: async () => ({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 1, totalAmount: 0, metrics: overview.kitchen }),
    wastes: async () => ({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 1, totalAmount: 0, summary: overview.wastes }),
    export: async () => undefined,
  },
}))

function renderReports(search = '') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/reports${search}`]}>
        <ReportsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ReportsPage', () => {
  it('renders managerial KPIs from the API mapper, not hardcoded preview amounts', async () => {
    renderReports()
    expect(await screen.findByText('Ventas del período')).toBeInTheDocument()
    expect(screen.getByText('Cobrado de esas ventas')).toBeInTheDocument()
    expect(screen.getByText('Saldo de esas ventas')).toBeInTheDocument()
    expect(screen.getByText('Ticket por atención')).toBeInTheDocument()
    expect(screen.queryByText('S/ 4,320.00')).not.toBeInTheDocument()
    expect(screen.getByText('Lomo saltado')).toBeInTheDocument()
    expect(screen.getByText('Filete de corvina')).toBeInTheDocument()
    expect(screen.getByText(/stock actual/i)).toBeInTheDocument()
    expect(screen.getByText(/No hay lotes con marcas de inicio y listo/)).toBeInTheDocument()
  })

  it('opens the sales detail with the same filters', async () => {
    const user = userEvent.setup()
    renderReports()
    await screen.findByText('Ventas del período')
    await user.click(screen.getByRole('button', { name: /Ventas del período/ }))
    expect(await screen.findByRole('heading', { name: 'Detalle de ventas' })).toBeInTheDocument()
    expect(screen.getByText('V-0001')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al resumen' })).toBeInTheDocument()
  })

  it('keeps apply/clear/refresh actions available', async () => {
    renderReports()
    expect(await screen.findByRole('button', { name: 'Aplicar filtros' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar reporte' })).toBeInTheDocument()
  })
})
