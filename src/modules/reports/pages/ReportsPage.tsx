import { useMemo, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, Checkbox, Input, PageHeader, SearchInput, Select, Spinner, Table } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { inventoryPath, ROUTES, tableServicePath } from '@/constants/routes'
import { reportsService } from '@/modules/reports/services/reports.service'
import { compactParams, defaultReportFilters, filtersFromSearch, filtersToSearch, todayInTimeZone } from '@/modules/reports/utils/reportFilters'
import type {
  MoneyKpi,
  PaymentScope,
  ReportFilters,
  ReportOverview,
  ReportPreset,
  ReportView,
  SeriesPoint,
} from '@/modules/reports/types/reports.types'
import { REPORT_PRESETS } from '@/modules/reports/types/reports.types'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/reports.css'

const METHOD_COLORS = ['#7c3aed', '#ea580c', '#16a34a', '#2563eb', '#db2777', '#0f766e']

function money(value: number, currency = 'PEN') {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: currency || 'PEN',
  }).format(value)
}

function formatWhen(value: string, timeZone?: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone })
}

function changeClass(percent: number | null) {
  if (percent == null) return 'reports-kpi__change--flat'
  if (percent > 0) return 'reports-kpi__change--up'
  if (percent < 0) return 'reports-kpi__change--down'
  return 'reports-kpi__change--flat'
}

export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const applied = useMemo(() => filtersFromSearch(params), [params])
  const [draft, setDraft] = useState<ReportFilters>(applied)
  const view = (['overview', 'sales', 'payments', 'products', 'kitchen', 'wastes'].includes(params.get('view') ?? '')
    ? params.get('view')
    : 'overview') as ReportView
  const queryClient = useQueryClient()
  const [exportError, setExportError] = useState<string | null>(null)

  function apply(next: ReportFilters = draft, extra?: Record<string, string | null | undefined>) {
    setDraft(next)
    setParams(
      filtersToSearch(next, {
        view: extra && 'view' in extra ? extra.view : view === 'overview' ? null : view,
        bucket: extra && 'bucket' in extra ? extra.bucket : params.get('bucket'),
        productId: extra && 'productId' in extra ? extra.productId : params.get('productId'),
        paymentMethodId: extra && 'paymentMethodId' in extra ? extra.paymentMethodId : params.get('paymentMethodId'),
        wasteReasonId: extra && 'wasteReasonId' in extra ? extra.wasteReasonId : params.get('wasteReasonId'),
        ...extra,
      }),
    )
  }

  async function exportCurrent() {
    setExportError(null)
    try {
      await reportsService.export(view === 'overview' ? 'overview' : view, applied)
    } catch (error) {
      setExportError(getErrorMessage(error))
    }
  }

  const overviewQuery = useQuery({
    queryKey: queryKeys.reports.overview(applied),
    queryFn: () => reportsService.overview(applied),
    placeholderData: keepPreviousData,
  })

  return (
    <section className="reports-page">
      <p className="reports-eyebrow">Restaurante / Gerencia</p>
      <PageHeader
        title="Resumen del negocio"
        description="Ventas, operación y pérdidas en una sola vista."
        actions={
          <Button variant="secondary" onClick={() => void exportCurrent()}>
            Exportar reporte
          </Button>
        }
      />
      <ReportFiltersBar
        draft={draft}
        onDraft={setDraft}
        onApply={() => apply(draft)}
        onSelectPreset={(preset) => {
          if (preset === 'custom') {
            const iso = todayInTimeZone(overviewQuery.data?.period.timezone)
            setDraft({ ...draft, preset, from: iso, to: iso })
            return
          }
          apply({ ...draft, preset })
        }}
        onClear={() => apply(defaultReportFilters(), { view: null, bucket: null, productId: null, paymentMethodId: null, wasteReasonId: null })}
        onRefresh={() => void queryClient.invalidateQueries({ queryKey: ['reports'] })}
      />
      {overviewQuery.isFetching ? <Spinner size="sm" label="Actualizando reportes" /> : null}
      {overviewQuery.data ? (
        <p className="reports-updated">
          {overviewQuery.data.period.label} · {overviewQuery.data.period.timezone} · Actualizado {formatWhen(overviewQuery.data.generatedAt, overviewQuery.data.period.timezone)}
        </p>
      ) : null}
      {exportError ? <p className="reports-error">{exportError}</p> : null}
      {overviewQuery.data?.period.incompleteReason ? <p className="reports-warn">{overviewQuery.data.period.incompleteReason}</p> : null}
      {overviewQuery.isError ? (
        <div className="reports-error">
          {getErrorMessage(overviewQuery.error)}{' '}
          <Button size="sm" variant="secondary" onClick={() => void overviewQuery.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : null}

      {view === 'overview' ? (
        <ReportOverview
          data={overviewQuery.data}
          loading={overviewQuery.isLoading}
          currency={overviewQuery.data?.restaurant.currency ?? 'PEN'}
          onOpen={(nextView, extra) => apply(applied, { view: nextView, ...extra })}
          onScope={(scope) => apply({ ...applied, paymentScope: scope })}
        />
      ) : (
        <ReportRecords view={view} filters={applied} currency={overviewQuery.data?.restaurant.currency ?? 'PEN'} onBack={() => apply(applied, { view: null, bucket: null, productId: null, paymentMethodId: null, wasteReasonId: null })} />
      )}
    </section>
  )
}

function ReportFiltersBar({
  draft,
  onDraft,
  onApply,
  onSelectPreset,
  onClear,
  onRefresh,
}: {
  draft: ReportFilters
  onDraft: (filters: ReportFilters) => void
  onApply: () => void
  onSelectPreset: (preset: ReportPreset) => void
  onClear: () => void
  onRefresh: () => void
}) {
  return (
    <form
      className="reports-filters"
      onSubmit={(event) => {
        event.preventDefault()
        onApply()
      }}
    >
      <div className="reports-filters__presets" role="group" aria-label="Período">
        {REPORT_PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            className={`reports-chip${draft.preset === preset.value ? ' reports-chip--active' : ''}`}
            onClick={() => onSelectPreset(preset.value)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      {draft.preset === 'custom' ? (
        <div className="reports-filters__dates">
          <Input label="Desde" type="date" value={draft.from} onChange={(event) => onDraft({ ...draft, from: event.target.value })} />
          <Input label="Hasta" type="date" value={draft.to} onChange={(event) => onDraft({ ...draft, to: event.target.value })} />
        </div>
      ) : null}
      <div className="reports-filters__actions">
        <Checkbox
          className="reports-check"
          label="Comparar con período anterior equivalente"
          checked={draft.compare}
          onChange={(event) => onDraft({ ...draft, compare: event.target.checked })}
        />
        <Button type="submit">Aplicar filtros</Button>
        <Button type="button" variant="secondary" onClick={onClear}>
          Limpiar filtros
        </Button>
        <Button type="button" variant="ghost" onClick={onRefresh}>
          Actualizar
        </Button>
      </div>
    </form>
  )
}

function ReportOverview({
  data,
  loading,
  currency,
  onOpen,
  onScope,
}: {
  data?: ReportOverview
  loading: boolean
  currency: string
  onOpen: (view: ReportView, extra?: Record<string, string | null | undefined>) => void
  onScope: (scope: PaymentScope) => void
}) {
  if (loading && !data) return <Spinner size="md" label="Cargando resumen gerencial" />
  if (!data) return <p className="reports-empty">No hay resumen para mostrar.</p>

  const kpis: { key: ReportView; kpi: MoneyKpi }[] = [
    { key: 'sales', kpi: data.kpis.sales },
    { key: 'payments', kpi: data.kpis.collected },
    { key: 'sales', kpi: data.kpis.balance },
    { key: 'sales', kpi: data.kpis.ticket },
  ]

  return (
    <>
      <div className="reports-kpis">
        {kpis.map((item, index) => (
          <button key={`${item.kpi.label}-${index}`} type="button" className="reports-kpi" onClick={() => onOpen(item.key)}>
            <span className="reports-kpi__label">{item.kpi.label}</span>
            <span className="reports-kpi__value">
              {item.kpi.available === false ? 'Información no disponible' : money(item.kpi.value, currency)}
            </span>
            <span className="reports-kpi__meta">{item.kpi.available === false ? item.kpi.reason : item.kpi.description}</span>
            {item.kpi.changeLabel ? <span className={`reports-kpi__change ${changeClass(item.kpi.changePercent)}`}>{item.kpi.changeLabel}</span> : null}
          </button>
        ))}
      </div>
      <div className="reports-grid">
        <SalesChartCard series={data.series} currency={currency} periodLabel={data.period.grain === 'hour' ? 'Ventas por franja horaria' : 'Ventas por fecha'} onPoint={(key) => onOpen('sales', { bucket: key })} />
        <PaymentsCard data={data} currency={currency} onScope={onScope} onOpen={(methodId) => onOpen('payments', methodId ? { paymentMethodId: methodId } : undefined)} />
        <ProductsCard data={data} currency={currency} onOpen={() => onOpen('products')} onProduct={(id) => onOpen('products', { productId: id })} />
        <KitchenCard data={data} onOpen={() => onOpen('kitchen')} />
        <StockCard data={data} />
        <WastesCard data={data} currency={currency} onOpen={(reasonId) => onOpen('wastes', reasonId ? { wasteReasonId: reasonId } : undefined)} />
      </div>
      <p className="reports-footnote">
        {data.recognition.amountBasis} {data.recognition.ticketBasis} Los reportes se actualizan al cambiar la fecha.
      </p>
    </>
  )
}

function SalesChartCard({
  series,
  currency,
  periodLabel,
  onPoint,
}: {
  series: SeriesPoint[]
  currency: string
  periodLabel: string
  onPoint: (key: string) => void
}) {
  const max = Math.max(...series.map((item) => item.amount), 0)
  const peak = series.reduce<SeriesPoint | null>((best, item) => (!best || item.amount > best.amount ? item : best), null)
  return (
    <article className="reports-card reports-card--chart">
      <header className="reports-card__head">
        <div>
          <h2>{periodLabel}</h2>
          <p>Importe reconocido · {currency === 'PEN' ? 'S/' : currency}</p>
        </div>
        <button type="button" className="reports-link" onClick={() => onPoint('')}>
          Ver ventas →
        </button>
      </header>
      {series.length === 0 ? (
        <p className="reports-unavailable">Sin ventas en el período seleccionado.</p>
      ) : (
        <>
          <div className="reports-bars" role="list">
            {series.map((item) => (
              <button key={item.key} type="button" className="reports-bar" onClick={() => onPoint(item.key)} aria-label={`${item.label}: ${money(item.amount, currency)}, ${item.attendances} atenciones`}>
                <span className="reports-bar__track">
                  {item.amount > 0 ? <span className="reports-bar__value">{Math.round(item.amount).toLocaleString('es-PE')}</span> : null}
                  <span className="reports-bar__fill" style={{ height: `${max > 0 ? Math.max(item.amount > 0 ? 10 : 4, (item.amount / max) * 100) : 4}%` }} />
                </span>
                <span className="reports-bar__label">{item.label}</span>
              </button>
            ))}
          </div>
          {peak && peak.amount > 0 ? (
            <p className="reports-peak">Mayor venta: {peak.label} · {money(peak.amount, currency)}</p>
          ) : null}
          <table className="reports-chart-table">
            <caption>Resumen del gráfico</caption>
            <thead>
              <tr>
                <th scope="col">Intervalo</th>
                <th scope="col">Ventas</th>
                <th scope="col">Atenciones</th>
              </tr>
            </thead>
            <tbody>
              {series.map((item) => (
                <tr key={item.key}>
                  <td>{item.label}</td>
                  <td>{money(item.amount, currency)}</td>
                  <td>{item.attendances} atenciones</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </article>
  )
}

function PaymentsCard({
  data,
  currency,
  onScope,
  onOpen,
}: {
  data: ReportOverview
  currency: string
  onScope: (scope: PaymentScope) => void
  onOpen: (methodId?: string) => void
}) {
  const total = data.payments.total
  return (
    <article className="reports-card">
      <header className="reports-card__head">
        <div>
          <h2>Cobros por método</h2>
          <p>{data.payments.scopeLabel}</p>
        </div>
        <button type="button" className="reports-link" onClick={() => onOpen()}>
          Detalle →
        </button>
      </header>
      <Select
        label="Criterio"
        value={data.payments.scope}
        onChange={(event) => onScope(event.target.value as PaymentScope)}
        options={[
          { value: 'selected_sales', label: 'Cobros de las ventas seleccionadas' },
          { value: 'received_in_period', label: 'Cobros recibidos en el período' },
        ]}
      />
      {data.payments.methods.length === 0 ? (
        <p className="reports-unavailable">Sin cobros para el criterio activo.</p>
      ) : (
        <>
          <div className="reports-stack" aria-hidden>
            {data.payments.methods.map((method, index) => (
              <span key={method.paymentMethodId ?? method.name} style={{ width: `${method.sharePercent}%`, background: METHOD_COLORS[index % METHOD_COLORS.length] }} />
            ))}
          </div>
          <div className="reports-methods">
            {data.payments.methods.map((method, index) => (
              <button key={method.paymentMethodId ?? method.name} type="button" className="reports-method" onClick={() => onOpen(method.paymentMethodId ?? undefined)}>
                <span className="reports-dot" style={{ background: METHOD_COLORS[index % METHOD_COLORS.length] }} />
                <span>
                  <strong>{method.name}</strong>
                  <small>{method.count} {method.count === 1 ? 'operación' : 'operaciones'}</small>
                </span>
                <span className="reports-method__amount">
                  <strong>{money(method.amount, currency)}</strong>
                  <small>{method.sharePercent}%</small>
                </span>
              </button>
            ))}
          </div>
          <p className="reports-note">Total {money(total, currency)}. En efectivo se usa el importe aplicado, no el recibido antes del vuelto.</p>
        </>
      )}
    </article>
  )
}

function ProductsCard({
  data,
  currency,
  onOpen,
  onProduct,
}: {
  data: ReportOverview
  currency: string
  onOpen: () => void
  onProduct: (id: string) => void
}) {
  const max = Math.max(...data.products.items.map((item) => item.amount), 0)
  return (
    <article className="reports-card">
      <header className="reports-card__head">
        <div>
          <h2>Productos con mayor venta</h2>
          <p>Ranking por importe · Después de descuentos</p>
        </div>
        <button type="button" className="reports-link" onClick={onOpen}>
          Ver ranking →
        </button>
      </header>
      {data.products.items.length === 0 ? (
        <p className="reports-unavailable">Sin productos vendidos en el período.</p>
      ) : (
        <div className="reports-rank">
          {data.products.items.map((item) => (
            <button key={item.productId ?? item.name} type="button" className="reports-rank__row" onClick={() => (item.productId ? onProduct(item.productId) : onOpen())}>
              <span>
                <strong>{item.name}</strong>
                <small>{item.quantity} und. · {item.sharePercent}%</small>
                <span className="reports-rank__track">
                  <span className="reports-rank__fill" style={{ width: `${max > 0 ? (item.amount / max) * 100 : 0}%`, background: item.isOthers ? '#94a3b8' : '#7c3aed' }} />
                </span>
              </span>
              <strong>{money(item.amount, currency)}</strong>
            </button>
          ))}
        </div>
      )}
    </article>
  )
}

function KitchenCard({ data, onOpen }: { data: ReportOverview; onOpen: () => void }) {
  const sla = data.kitchen.overTarget
  return (
    <article className="reports-card">
      <header className="reports-card__head">
        <div>
          <h2>Cocina y entrega</h2>
          <p>Promedios ponderados por lote</p>
        </div>
        {sla.available && sla.quantity ? (
          <span className="reports-badge reports-badge--warn">{sla.quantity} de {sla.sampleQuantity} fuera de objetivo</span>
        ) : null}
      </header>
      <div className="reports-kitchen">
        <div>
          <span className="reports-kpi__label">Preparación promedio</span>
          {data.kitchen.prep.available ? <strong>{data.kitchen.prep.minutes} min</strong> : <p className="reports-unavailable">{data.kitchen.prep.reason}</p>}
        </div>
        <div>
          <span className="reports-kpi__label">Preparado → entregado</span>
          {data.kitchen.handoff.available ? <strong>{data.kitchen.handoff.minutes} min</strong> : <p className="reports-unavailable">{data.kitchen.handoff.reason}</p>}
        </div>
      </div>
      {!sla.available ? <p className="reports-unavailable">{sla.reason}</p> : null}
      <div className="reports-kitchen-list">
        {data.kitchen.areas.filter((area) => area.prepMinutes != null).map((area) => (
          <div key={area.id ?? area.name} className="reports-row">
            <span>{area.name}</span>
            <span>{area.prepMinutes} min</span>
          </div>
        ))}
      </div>
      <button type="button" className="reports-link" onClick={onOpen}>
        Ver tiempos y cumplimiento →
      </button>
      <p className="reports-note">Preparación: lotes terminados. Entrega: lotes entregados, incluida espera por coordinación.</p>
    </article>
  )
}

function StockCard({ data }: { data: ReportOverview }) {
  const navigate = useNavigate()
  const items = data.stock.items
  return (
    <article className="reports-card">
      <header className="reports-card__head">
        <div>
          <h2>Insumos que necesitan reposición</h2>
          <p>{data.stock.notice}</p>
        </div>
        <span className="reports-badge reports-badge--warn">Al corte del día</span>
      </header>
      {items.length === 0 ? (
        <p className="reports-unavailable">No hay insumos agotados ni bajo el mínimo.</p>
      ) : (
        <div className="reports-stock">
          {items.map((item) => (
            <button key={item.id} type="button" className="reports-row reports-row--button" onClick={() => void navigate(inventoryPath('kardex', item.id))}>
              <span>
                <strong>{item.name}</strong>
                <small className="reports-muted">Mínimo: {item.minStock} {item.unit}</small>
              </span>
              <span className={`reports-stock__qty ${item.level === 'out' ? 'reports-danger' : 'reports-warn-text'}`}>
                {item.stock} {item.unit}
                <small>{item.levelLabel}</small>
              </span>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="reports-link" onClick={() => void navigate(inventoryPath('stock', undefined, { level: 'out' }))}>
        Ver existencias →
      </button>
    </article>
  )
}

function WastesCard({ data, currency, onOpen }: { data: ReportOverview; currency: string; onOpen: (reasonId?: string) => void }) {
  return (
    <article className="reports-card">
      <header className="reports-card__head">
        <div>
          <h2>Mermas valorizadas</h2>
          <p>Pérdidas de stock y preparación</p>
        </div>
        <button type="button" className="reports-link" onClick={() => onOpen()}>
          Ver pérdidas →
        </button>
      </header>
      <strong className="reports-kpi__value">{money(data.wastes.amount, currency)}</strong>
      <p className="reports-note">{data.wastes.notice}</p>
      <div className="reports-waste-list">
        {data.wastes.byReason.map((item) => (
          <button key={item.name} type="button" className="reports-row reports-row--button" onClick={() => onOpen(item.wasteReasonId ?? undefined)}>
            <span>{item.name}</span>
            <span>{money(item.amount, currency)}</span>
          </button>
        ))}
      </div>
    </article>
  )
}

function ReportRecords({
  view,
  filters,
  currency,
  onBack,
}: {
  view: Exclude<ReportView, 'overview'>
  filters: ReportFilters
  currency: string
  onBack: () => void
}) {
  const [params] = useSearchParams()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('amount')
  const [categoryId, setCategoryId] = useState('')
  const [areaId, setAreaId] = useState('')
  const [methodId, setMethodId] = useState(params.get('paymentMethodId') ?? '')
  const [origin, setOrigin] = useState('')
  const [reasonId, setReasonId] = useState(params.get('wasteReasonId') ?? '')
  const [delayed, setDelayed] = useState(false)
  const extra = compactParams({
    page,
    search,
    sort: view === 'products' ? sort : '',
    category_id: categoryId,
    area_id: areaId,
    payment_method_id: methodId,
    bucket: params.get('bucket') ?? '',
    product_id: params.get('productId') ?? '',
    origin,
    waste_reason_id: reasonId,
    over_target: delayed ? 1 : '',
  })

  const salesQuery = useQuery({
    queryKey: queryKeys.reports.sales({ filters, extra }),
    queryFn: () => reportsService.sales(filters, extra),
    enabled: view === 'sales',
    placeholderData: keepPreviousData,
  })
  const paymentsQuery = useQuery({
    queryKey: queryKeys.reports.payments({ filters, extra }),
    queryFn: () => reportsService.payments(filters, extra),
    enabled: view === 'payments',
    placeholderData: keepPreviousData,
  })
  const productsQuery = useQuery({
    queryKey: queryKeys.reports.products({ filters, extra }),
    queryFn: () => reportsService.products(filters, extra),
    enabled: view === 'products',
    placeholderData: keepPreviousData,
  })
  const kitchenQuery = useQuery({
    queryKey: queryKeys.reports.kitchen({ filters, extra }),
    queryFn: () => reportsService.kitchen(filters, extra),
    enabled: view === 'kitchen',
    placeholderData: keepPreviousData,
  })
  const wastesQuery = useQuery({
    queryKey: queryKeys.reports.wastes({ filters, extra }),
    queryFn: () => reportsService.wastes(filters, extra),
    enabled: view === 'wastes',
    placeholderData: keepPreviousData,
  })

  const titles: Record<typeof view, string> = {
    sales: 'Detalle de ventas',
    payments: 'Detalle de cobros',
    products: 'Productos vendidos',
    kitchen: 'Preparación y entrega',
    wastes: 'Mermas del período',
  }

  const current =
    view === 'sales' ? salesQuery : view === 'payments' ? paymentsQuery : view === 'products' ? productsQuery : view === 'kitchen' ? kitchenQuery : wastesQuery

  return (
    <article className="reports-card">
      <header className="reports-card__head">
        <div>
          <h2>{titles[view]}</h2>
          <p>Los mismos filtros del resumen. Exporta todos los registros que cumplen el criterio, no solo esta página.</p>
        </div>
        <div className="reports-filters__actions">
          <Button variant="ghost" onClick={onBack}>
            Volver al resumen
          </Button>
          <Button variant="secondary" onClick={() => {
            const exportExtra = Object.fromEntries(Object.entries(extra).filter(([key]) => key !== 'page').map(([key, value]) => [key, String(value)]))
            void reportsService.export(view, filters, exportExtra)
          }}>
            Exportar CSV
          </Button>
        </div>
      </header>
      <div className="reports-detail-filters">
        <SearchInput label="" placeholder="Buscar…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
        {view === 'products' ? (
          <>
            <Select label="Orden" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }} options={[{ value: 'amount', label: 'Ordenar por importe' }, { value: 'quantity', label: 'Ordenar por unidades' }]} />
            <Select
              label="Categoría"
              value={categoryId}
              onChange={(event) => { setCategoryId(event.target.value); setPage(1) }}
              options={[{ value: '', label: 'Todas las categorías' }, ...((productsQuery.data?.categories ?? []).map((item) => ({ value: item.id, label: item.name })))]}
            />
          </>
        ) : null}
        {view === 'kitchen' ? (
          <>
            <Select
              label="Estación"
              value={areaId}
              onChange={(event) => { setAreaId(event.target.value); setPage(1) }}
              options={[{ value: '', label: 'Todas las estaciones' }, ...((kitchenQuery.data?.metrics.areaOptions ?? []).map((item) => ({ value: item.id, label: item.name })))]}
            />
            <Checkbox
              label="Solo preparaciones fuera de objetivo"
              checked={delayed}
              onChange={(event) => { setDelayed(event.target.checked); setPage(1) }}
            />
          </>
        ) : null}
        {view === 'payments' ? (
          <Select
            label="Método"
            value={methodId}
            onChange={(event) => { setMethodId(event.target.value); setPage(1) }}
            options={[{ value: '', label: 'Todos los métodos' }, ...((paymentsQuery.data?.methods ?? []).map((item) => ({ value: String((item as { payment_method_id?: string }).payment_method_id ?? ''), label: String((item as { name?: string }).name ?? 'Método') })).filter((item) => item.value))]}
          />
        ) : null}
        {view === 'wastes' ? (
          <>
            <Select
              label="Origen"
              value={origin}
              onChange={(event) => { setOrigin(event.target.value); setPage(1) }}
              options={[
                { value: '', label: 'Todos los orígenes' },
                { value: 'STOCK', label: 'Merma de insumo en stock' },
                { value: 'PREPARATION', label: 'Pérdida de preparación ya consumida' },
              ]}
            />
            <Select
              label="Motivo"
              value={reasonId}
              onChange={(event) => { setReasonId(event.target.value); setPage(1) }}
              options={[{ value: '', label: 'Todos los motivos' }, ...((wastesQuery.data?.summary.byReason ?? []).filter((item) => item.wasteReasonId).map((item) => ({ value: item.wasteReasonId as string, label: item.name })))]}
            />
          </>
        ) : null}
      </div>
      {current.isError ? <p className="reports-error">{getErrorMessage(current.error)}</p> : null}
      {view === 'sales' ? <SalesTable query={salesQuery} currency={currency} page={page} onPage={setPage} /> : null}
      {view === 'payments' ? <PaymentsTable query={paymentsQuery} currency={currency} page={page} onPage={setPage} /> : null}
      {view === 'products' ? <ProductsTable query={productsQuery} currency={currency} page={page} onPage={setPage} /> : null}
      {view === 'kitchen' ? <KitchenTable query={kitchenQuery} page={page} onPage={setPage} /> : null}
      {view === 'wastes' ? <WastesTable query={wastesQuery} currency={currency} page={page} onPage={setPage} /> : null}
    </article>
  )
}

function Pager({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (page: number) => void }) {
  if (total === 0) return null
  return (
    <div className="reports-pager">
      <span>
        Página {page} de {totalPages} · {total} registro{total === 1 ? '' : 's'}
      </span>
      <div>
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Anterior
        </button>{' '}
        <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Siguiente
        </button>
      </div>
    </div>
  )
}

function SalesTable({ query, currency, page, onPage }: { query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof reportsService.sales>>>>; currency: string; page: number; onPage: (page: number) => void }) {
  const navigate = useNavigate()
  const data = query.data
  return (
    <>
      <p className="reports-note">Total {money(data?.totalAmount ?? 0, currency)}</p>
      <div className="reports-table-wrap">
        <Table
          columns={[
            { key: 'sale', header: 'Venta', render: (row) => row.saleNumber },
            { key: 'when', header: 'Reconocida', render: (row) => formatWhen(row.recognizedAt) },
            { key: 'table', header: 'Mesa', render: (row) => `${row.tableName} · ${row.accountName}` },
            { key: 'status', header: 'Estado', render: (row) => <Badge variant={row.status === 'CLOSED' ? 'success' : 'warning'}>{row.statusLabel}</Badge> },
            { key: 'total', header: 'Total', className: 'ds-table__num', render: (row) => money(row.total, currency) },
            { key: 'balance', header: 'Saldo', className: 'ds-table__num', render: (row) => money(row.balance, currency) },
          ]}
          data={data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin ventas"
          emptyDescription="No hay ventas reconocidas en este período."
          onRowClick={(row) => row.tableId && void navigate(tableServicePath(row.tableId))}
        />
      </div>
      <Pager page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPage={onPage} />
    </>
  )
}

function PaymentsTable({ query, currency, page, onPage }: { query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof reportsService.payments>>>>; currency: string; page: number; onPage: (page: number) => void }) {
  const navigate = useNavigate()
  const data = query.data
  return (
    <>
      <p className="reports-note">{data?.scopeLabel} · Total {money(data?.totalAmount ?? 0, currency)}</p>
      <div className="reports-table-wrap">
        <Table
          columns={[
            { key: 'when', header: 'Fecha', render: (row) => (row.createdAt ? formatWhen(row.createdAt) : '—') },
            { key: 'method', header: 'Método', render: (row) => row.methodName },
            { key: 'amount', header: 'Aplicado', className: 'ds-table__num', render: (row) => money(row.amount, currency) },
            { key: 'change', header: 'Vuelto', className: 'ds-table__num', render: (row) => money(row.changeAmount, currency) },
            { key: 'sale', header: 'Venta', render: (row) => row.saleNumber ?? '—' },
            { key: 'user', header: 'Cajero', render: (row) => row.userName ?? '—' },
          ]}
          data={data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin cobros"
          onRowClick={(row) => row.tableId && void navigate(tableServicePath(row.tableId))}
        />
      </div>
      <Pager page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPage={onPage} />
    </>
  )
}

function ProductsTable({ query, currency, page, onPage }: { query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof reportsService.products>>>>; currency: string; page: number; onPage: (page: number) => void }) {
  const data = query.data
  return (
    <>
      <p className="reports-note">Importe {money(data?.totalAmount ?? 0, currency)}</p>
      <div className="reports-table-wrap">
        <Table
          columns={[
            { key: 'name', header: 'Producto', render: (row) => row.name },
            { key: 'cat', header: 'Categoría', render: (row) => row.categoryName },
            { key: 'qty', header: 'Unidades', className: 'ds-table__num', render: (row) => row.quantity },
            { key: 'amount', header: 'Importe', className: 'ds-table__num', render: (row) => money(row.amount, currency) },
            { key: 'share', header: '%', className: 'ds-table__num', render: (row) => `${row.sharePercent}%` },
          ]}
          data={data?.items ?? []}
          getRowId={(row) => row.productId ?? row.name}
          isLoading={query.isLoading}
          emptyTitle="Sin productos"
        />
      </div>
      <Pager page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPage={onPage} />
    </>
  )
}

function KitchenTable({ query, page, onPage }: { query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof reportsService.kitchen>>>>; page: number; onPage: (page: number) => void }) {
  const navigate = useNavigate()
  const data = query.data
  return (
    <>
      <p className="reports-note">Casos con marcas de tiempo por lote. La espera conjunta no se cuenta como demora de pases.</p>
      <div className="reports-table-wrap">
        <Table
          columns={[
            { key: 'order', header: 'Comanda', render: (row) => `#${row.orderNumber}` },
            { key: 'table', header: 'Mesa', render: (row) => row.tableName },
            { key: 'product', header: 'Producto', render: (row) => row.productName },
            { key: 'area', header: 'Estación', render: (row) => row.areaName },
            { key: 'prep', header: 'Prep.', render: (row) => (row.prepMinutes != null ? `${row.prepMinutes} min` : 's/d') },
            { key: 'flag', header: 'Objetivo', render: (row) => (row.overTarget ? <Badge variant="warning">Fuera</Badge> : <Badge variant="success">Ok</Badge>) },
          ]}
          data={data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin casos con tiempos"
          emptyDescription={data?.metrics.prep.reason ?? 'No hay lotes medibles.'}
          onRowClick={(row) => {
            if (row.tableId) void navigate(tableServicePath(row.tableId))
            else void navigate(ROUTES.kitchenPass)
          }}
        />
      </div>
      <Pager page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPage={onPage} />
    </>
  )
}

function WastesTable({ query, currency, page, onPage }: { query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof reportsService.wastes>>>>; currency: string; page: number; onPage: (page: number) => void }) {
  const navigate = useNavigate()
  const data = query.data
  return (
    <>
      <p className="reports-note">Costo {money(data?.totalAmount ?? 0, currency)}. {data?.summary.notice}</p>
      <div className="reports-table-wrap">
        <Table
          columns={[
            { key: 'code', header: 'Código', render: (row) => row.code },
            { key: 'origin', header: 'Origen', render: (row) => row.originLabel },
            { key: 'item', header: 'Insumo', render: (row) => row.ingredientName },
            { key: 'reason', header: 'Motivo', render: (row) => row.reasonName },
            { key: 'qty', header: 'Cant.', render: (row) => `${row.quantity} ${row.unit}` },
            { key: 'cost', header: 'Costo', className: 'ds-table__num', render: (row) => money(row.totalCost, currency) },
          ]}
          data={data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin mermas"
          onRowClick={(row) => row.ingredientId && void navigate(inventoryPath('wastes', row.ingredientId))}
        />
      </div>
      <Pager page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPage={onPage} />
    </>
  )
}
