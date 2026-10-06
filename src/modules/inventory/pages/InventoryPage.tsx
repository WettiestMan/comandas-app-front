import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Badge, Button, Can, Input, Modal, PageHeader, SearchInput, Select, Spinner, Table, Textarea } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { queryKeys } from '@/constants/queryKeys'
import { AdjustmentModal } from '@/modules/inventory/components/AdjustmentModal'
import { MovementMenu } from '@/modules/inventory/components/MovementMenu'
import { ReceiptModal } from '@/modules/inventory/components/ReceiptModal'
import { formatInventoryQty, inventoryService, wasteOriginLabel } from '@/modules/inventory/services/inventory.service'
import type { InventoryView, KardexRow, RegisterWastePayload, StockLevel, WasteOrigin } from '@/modules/inventory/types/inventory.types'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/inventory.css'

const VIEWS: { key: InventoryView; label: string }[] = [
  { key: 'stock', label: 'Stock' },
  { key: 'kardex', label: 'Kardex' },
  { key: 'wastes', label: 'Mermas' },
]

const LEVELS: { value: string; label: string }[] = [
  { value: '', label: 'Todos los niveles' },
  { value: 'out', label: 'Sin stock' },
  { value: 'below', label: 'Bajo mínimo' },
  { value: 'at', label: 'En mínimo' },
  { value: 'above', label: 'Sobre mínimo' },
]

function levelVariant(level: StockLevel): 'danger' | 'warning' | 'info' | 'success' {
  if (level === 'out') return 'danger'
  if (level === 'below') return 'warning'
  if (level === 'at') return 'info'
  return 'success'
}

function formatWhen(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function InventoryPage() {
  const [params, setParams] = useSearchParams()
  const view = (['stock', 'kardex', 'wastes'].includes(params.get('view') ?? '') ? params.get('view') : 'stock') as InventoryView
  const [wasteOpen, setWasteOpen] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [adjustmentOpen, setAdjustmentOpen] = useState(false)

  function setView(next: InventoryView) {
    const nextParams = new URLSearchParams(params)
    nextParams.set('view', next)
    setParams(nextParams, { replace: true })
  }

  function openKardex(ingredientId: string) {
    const nextParams = new URLSearchParams(params)
    nextParams.set('view', 'kardex')
    nextParams.set('ingredient', ingredientId)
    setParams(nextParams)
  }

  return (
    <section className="inventory-page">
      <PageHeader
        title="Inventario y stock"
        description="Insumos · Movimientos · Mermas"
        actions={
          <div className="inventory-header-actions">
            <MovementMenu onReceipt={() => setReceiptOpen(true)} onAdjustment={() => setAdjustmentOpen(true)} />
            <Can permission={PERMISSIONS.INVENTARIO_MERMAS}>
              <Button onClick={() => setWasteOpen(true)}>+ Registrar merma</Button>
            </Can>
          </div>
        }
      />
      <div className="inventory-tabs" role="tablist" aria-label="Inventario">
        {VIEWS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`inventory-tab${view === item.key ? ' inventory-tab--active' : ''}`}
            onClick={() => setView(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {view === 'stock' ? <StockPanel onOpenKardex={openKardex} /> : null}
      {view === 'kardex' ? <KardexPanel /> : null}
      {view === 'wastes' ? <WastesPanel /> : null}
      <WasteModal open={wasteOpen} onClose={() => setWasteOpen(false)} />
      <ReceiptModal open={receiptOpen} onClose={() => setReceiptOpen(false)} />
      <AdjustmentModal open={adjustmentOpen} onClose={() => setAdjustmentOpen(false)} />
    </section>
  )
}

function StockPanel({ onOpenKardex }: { onOpenKardex: (id: string) => void }) {
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState(params.get('level') ?? '')
  const [page, setPage] = useState(1)
  const metaQuery = useQuery({ queryKey: queryKeys.inventory.meta, queryFn: inventoryService.meta })
  const query = useQuery({
    queryKey: queryKeys.inventory.stock({ search, category, level, page }),
    queryFn: () => inventoryService.stock({ search, category, level, page }),
  })
  const data = query.data

  return (
    <div className="inventory-panel">
      <header className="inventory-panel__head">
        <div>
          <h2>Existencias por insumo</h2>
          <p>Cantidades registradas en el sistema, no un conteo físico confirmado.</p>
        </div>
        <p className="inventory-panel__meta">{data?.asOf ? `Actualizado ${formatWhen(data.asOf)}` : 'Stock registrado'}</p>
      </header>
      <div className="inventory-filters">
        <SearchInput label="" placeholder="Buscar código o insumo…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
        <Select
          label=""
          value={category}
          onChange={(event) => { setCategory(event.target.value); setPage(1) }}
          options={[{ value: '', label: 'Todas las categorías' }, ...(metaQuery.data?.categories ?? []).map((item) => ({ value: item, label: item }))]}
        />
        <Select label="" value={level} onChange={(event) => { setLevel(event.target.value); setPage(1) }} options={LEVELS} />
      </div>
      {query.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(query.error)}</p> : null}
      <div className="inventory-table-wrap">
        <Table
          columns={[
            { key: 'name', header: 'Insumo', render: (row) => <span><strong>{row.name}</strong><small>{row.code}{row.category ? ` · ${row.category}` : ''}</small></span> },
            { key: 'stock', header: 'Stock registrado', render: (row) => formatInventoryQty(row.stockRegistered, row.unit) },
            { key: 'min', header: 'Mínimo', render: (row) => formatInventoryQty(row.minStock, row.unit) },
            { key: 'cost', header: 'Costo promedio', render: (row) => `${formatCurrency(row.averageCost)} / ${row.unit}` },
            { key: 'level', header: 'Nivel', render: (row) => <Badge variant={levelVariant(row.level)}>{row.levelLabel}</Badge> },
            { key: 'action', header: '', render: (row) => <Button variant="ghost" size="sm" onClick={() => onOpenKardex(row.id)}>Ver kardex</Button> },
          ]}
          data={data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin existencias"
          emptyDescription="No hay insumos que coincidan con la búsqueda o el filtro."
        />
      </div>
      <Pager page={data?.page ?? 1} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} disabled={query.isFetching} />
    </div>
  )
}

function KardexPanel() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [reason, setReason] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<KardexRow | null>(null)
  const ingredientId = params.get('ingredient') ?? ''
  const metaQuery = useQuery({ queryKey: queryKeys.inventory.meta, queryFn: inventoryService.meta })
  const query = useQuery({
    queryKey: queryKeys.inventory.kardex({ search, ingredientId, reason, from, to, page }),
    queryFn: () => inventoryService.kardex({ search, ingredientId, reason, from, to, page }),
  })
  const selected = metaQuery.data?.ingredients.find((item) => item.id === ingredientId)

  return (
    <div className="inventory-panel">
      <header className="inventory-panel__head">
        <div>
          <h2>Trazabilidad de movimientos</h2>
          <p>El saldo anterior y resultante corresponde al mismo insumo. El saldo inicial no se calcula solo con esta página.</p>
        </div>
      </header>
      <div className="inventory-filters">
        <SearchInput label="" placeholder="Buscar código o insumo…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
        <Select
          label=""
          value={ingredientId}
          onChange={(event) => {
            const next = new URLSearchParams(params)
            if (event.target.value) next.set('ingredient', event.target.value)
            else next.delete('ingredient')
            setParams(next)
            setPage(1)
          }}
          options={[{ value: '', label: 'Todos los insumos' }, ...(metaQuery.data?.ingredients ?? []).map((item) => ({ value: item.id, label: `${item.name} · ${item.code}` }))]}
        />
        <Select
          label=""
          value={reason}
          onChange={(event) => { setReason(event.target.value); setPage(1) }}
          options={[{ value: '', label: 'Todos los movimientos' }, ...(metaQuery.data?.reasons ?? [])]}
        />
        <Input label="" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} />
        <Input label="" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} />
      </div>
      {selected ? (
        <div className="inventory-chip">
          <span>{selected.name} · Unidad: {selected.unit}</span>
          <Button variant="ghost" size="sm" onClick={() => { const next = new URLSearchParams(params); next.delete('ingredient'); setParams(next) }}>
            Ver todos
          </Button>
        </div>
      ) : null}
      {query.data?.openingBalance ? (
        <p className="inventory-opening">Saldo inicial del período: {formatInventoryQty(query.data.openingBalance.quantity, selected?.unit)}</p>
      ) : null}
      {query.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(query.error)}</p> : null}
      <div className="inventory-table-wrap">
        <Table
          columns={[
            { key: 'when', header: 'Fecha / origen', render: (row) => <span><strong>{formatWhen(row.occurredAt)}</strong><small>{row.document}</small></span> },
            { key: 'item', header: 'Insumo', render: (row) => row.ingredientName },
            { key: 'type', header: 'Movimiento', render: (row) => row.reasonLabel },
            { key: 'qty', header: 'Cantidad', render: (row) => formatInventoryQty(row.quantity, row.unit) },
            { key: 'before', header: 'Anterior', render: (row) => formatInventoryQty(row.stockBefore, row.unit) },
            { key: 'after', header: 'Resultante', render: (row) => formatInventoryQty(row.stockAfter, row.unit) },
            { key: 'user', header: 'Responsable', render: (row) => row.userName || 'Proceso' },
          ]}
          data={query.data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin movimientos"
          emptyDescription="Todavía no hay movimientos persistidos para este filtro."
          onRowClick={setDetail}
        />
      </div>
      <p className="inventory-footnote">Más recientes al final del período · Cada saldo corresponde a su insumo y unidad.</p>
      <Pager page={query.data?.page ?? 1} totalPages={query.data?.totalPages ?? 1} total={query.data?.total ?? 0} onPageChange={setPage} disabled={query.isFetching} />
      <KardexDetailModal row={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function WastesPanel() {
  const [search, setSearch] = useState('')
  const [origin, setOrigin] = useState('')
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: queryKeys.inventory.wastes({ search, origin, page }),
    queryFn: () => inventoryService.wastes({ search, origin, page }),
  })

  return (
    <div className="inventory-panel">
      <header className="inventory-panel__head">
        <div>
          <h2>Mermas y desperdicios</h2>
          <p>Una pérdida de preparación ya consumida se vincula al movimiento original: no genera otra salida.</p>
        </div>
      </header>
      <div className="inventory-filters">
        <SearchInput label="" placeholder="Buscar código o insumo…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
        <Select
          label=""
          value={origin}
          onChange={(event) => { setOrigin(event.target.value); setPage(1) }}
          options={[
            { value: '', label: 'Todos los registros' },
            { value: 'STOCK', label: 'Insumo en stock' },
            { value: 'PREPARATION', label: 'Preparación ya consumida' },
          ]}
        />
      </div>
      {query.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(query.error)}</p> : null}
      <div className="inventory-table-wrap">
        <Table
          columns={[
            { key: 'code', header: 'Registro', render: (row) => <span><strong>{row.code || row.id}</strong><small>{formatWhen(row.occurredAt)}</small></span> },
            { key: 'item', header: 'Insumo', render: (row) => <span><strong>{row.ingredientName}</strong><small>{row.orderNumber ? `Comanda #${row.orderNumber}` : row.origin === 'STOCK' ? 'Stock' : 'Preparación'}</small></span> },
            { key: 'qty', header: 'Cantidad', render: (row) => formatInventoryQty(row.quantity, row.unit) },
            { key: 'reason', header: 'Motivo', render: (row) => <span>{row.reason}{row.notes ? <small>{row.notes}</small> : null}</span> },
            { key: 'effect', header: 'Efecto en stock', render: (row) => <Badge variant={row.affectsStock ? 'warning' : 'info'}>{row.effectLabel}</Badge> },
            { key: 'cost', header: 'Costo atribuido', render: (row) => formatCurrency(row.totalCost) },
            { key: 'user', header: 'Usuario', render: (row) => row.userName || '—' },
          ]}
          data={query.data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={query.isLoading}
          emptyTitle="Sin mermas"
          emptyDescription="Cuando registres una merma, aparecerá aquí con su efecto en stock."
        />
      </div>
      <Pager page={query.data?.page ?? 1} totalPages={query.data?.totalPages ?? 1} total={query.data?.total ?? 0} onPageChange={setPage} disabled={query.isFetching} />
    </div>
  )
}

function WasteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const metaQuery = useQuery({ queryKey: queryKeys.inventory.meta, queryFn: inventoryService.meta, enabled: open })
  const [origin, setOrigin] = useState<WasteOrigin>('STOCK')
  const [ingredientId, setIngredientId] = useState('')
  const [sourceId, setSourceId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [reasonId, setReasonId] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState('')

  useEffect(() => {
    if (open) {
      setIdempotencyKey(crypto.randomUUID ? crypto.randomUUID() : `waste-${Date.now()}`)
      setOrigin('STOCK')
      setIngredientId('')
      setSourceId('')
      setQuantity('')
      setReasonId('')
      setNotes('')
      setError('')
    }
  }, [open])

  const ingredient = metaQuery.data?.ingredients.find((item) => item.id === ingredientId)
  const source = metaQuery.data?.consumptionSources.find((item) => item.id === sourceId)
  const reason = metaQuery.data?.wasteReasons.find((item) => item.id === reasonId)
  const qty = Number(quantity)
  const unit = origin === 'PREPARATION' ? source?.unit : ingredient?.unit
  const current = origin === 'PREPARATION' ? source?.remainingQty ?? 0 : ingredient?.stockCurrent ?? 0
  const projected = origin === 'PREPARATION' ? current : current - (Number.isFinite(qty) ? qty : 0)
  const cost = (origin === 'PREPARATION' ? source?.unitCost ?? 0 : ingredient?.averageCost ?? 0) * (Number.isFinite(qty) ? qty : 0)
  const affectsStock = origin === 'STOCK'

  const mutation = useMutation({
    mutationFn: (payload: RegisterWastePayload) => inventoryService.registerWaste(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      onClose()
    },
    onError: (err) => setError(getErrorMessage(err)),
  })

  const canSubmit = useMemo(() => {
    if (!Number.isFinite(qty) || qty <= 0 || !reasonId) return false
    if (origin === 'STOCK') return Boolean(ingredientId) && (projected >= -0.0001 || Boolean(metaQuery.data?.allowNegativeStock))
    return Boolean(sourceId) && qty <= (source?.remainingQty ?? 0) + 0.0001
  }, [qty, reasonId, origin, ingredientId, sourceId, projected, source, metaQuery.data?.allowNegativeStock])

  function submit() {
    setError('')
    if (reason?.requiresNote && !notes.trim()) {
      setError('Este motivo requiere una observación.')
      return
    }
    if (/otro/i.test(reason?.name ?? '') && !notes.trim()) {
      setError('La observación es obligatoria cuando el motivo es Otro.')
      return
    }
    mutation.mutate({
      origin,
      ingredientId: origin === 'STOCK' ? ingredientId : undefined,
      sourceMovementId: origin === 'PREPARATION' ? sourceId : undefined,
      quantity: qty,
      wasteReasonId: reasonId,
      notes: notes.trim() || undefined,
      idempotencyKey,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar merma"
      size="lg"
      closeDisabled={mutation.isPending}
      footer={
        <div className="inventory-modal-foot">
          <p>{affectsStock ? 'Generará una salida de merma en el kardex.' : 'Documenta la pérdida sin descontar de nuevo el stock.'}</p>
          <Button onClick={submit} disabled={!canSubmit} loading={mutation.isPending}>
            Confirmar merma
          </Button>
        </div>
      }
    >
      <div className="inventory-modal">
        {metaQuery.isLoading ? <Spinner size="sm" label="Cargando catálogo" /> : null}
        <Select
          label="Origen de la pérdida"
          value={origin}
          onChange={(event) => setOrigin(event.target.value as WasteOrigin)}
          options={[
            { value: 'STOCK', label: 'Insumo en stock · Descontar existencias' },
            { value: 'PREPARATION', label: 'Desperdicio de preparación ya consumida' },
          ]}
        />
        {origin === 'STOCK' ? (
          <Select
            label="Insumo"
            value={ingredientId}
            onChange={(event) => setIngredientId(event.target.value)}
            options={[{ value: '', label: 'Selecciona un insumo' }, ...(metaQuery.data?.ingredients ?? []).map((item) => ({ value: item.id, label: `${item.name} · ${item.unit}` }))]}
          />
        ) : (
          <Select
            label="Consumo de preparación"
            value={sourceId}
            onChange={(event) => setSourceId(event.target.value)}
            options={[
              { value: '', label: 'Selecciona un consumo original' },
              ...(metaQuery.data?.consumptionSources ?? []).map((item) => ({
                value: item.id,
                label: `${item.ingredientName} · Comanda #${item.orderNumber ?? '—'} · ${formatInventoryQty(item.remainingQty, item.unit)} pendientes`,
              })),
            ]}
          />
        )}
        <div className="inventory-modal__grid">
          <Input label={`Cantidad${unit ? ` (${unit})` : ''}`} type="number" min="0" step="0.001" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          <Select
            label="Motivo"
            value={reasonId}
            onChange={(event) => setReasonId(event.target.value)}
            options={[{ value: '', label: 'Selecciona un motivo' }, ...(metaQuery.data?.wasteReasons ?? []).map((item) => ({ value: item.id, label: item.name }))]}
          />
        </div>
        <Textarea label="Observación" placeholder="Describe lo ocurrido…" value={notes} onChange={(event) => setNotes(event.target.value)} />
        <dl className="inventory-preview">
          <div><dt>{origin === 'PREPARATION' ? 'Pendiente de atribuir' : 'Stock actual'}</dt><dd>{formatInventoryQty(current, unit)}</dd></div>
          <div><dt>{origin === 'PREPARATION' ? 'Pendiente después' : 'Stock después'}</dt><dd>{formatInventoryQty(projected, unit)}</dd></div>
          <div><dt>Costo estimado de la pérdida</dt><dd>{formatCurrency(cost)}</dd></div>
        </dl>
        {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
        <p className="inventory-footnote">{wasteOriginLabel(origin)}</p>
      </div>
    </Modal>
  )
}

function KardexDetailModal({ row, onClose }: { row: KardexRow | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState('')

  useEffect(() => {
    if (row) {
      setNotes('')
      setError('')
      setIdempotencyKey(crypto.randomUUID ? crypto.randomUUID() : `reverse-${row.id}-${Date.now()}`)
    }
  }, [row])

  const mutation = useMutation({
    mutationFn: () => inventoryService.reverse(row!.id, { notes: notes.trim(), idempotencyKey }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      onClose()
    },
    onError: (err) => setError(getErrorMessage(err)),
  })

  const canReverse = Boolean(row) && row?.reason !== 'REVERSAL' && !row?.isReversed && !row?.reversedMovementId

  return (
    <Modal
      open={Boolean(row)}
      onClose={onClose}
      title="Detalle del movimiento"
      closeDisabled={mutation.isPending}
      footer={
        <div className="inventory-modal-foot">
          <p>{row?.document || 'Movimiento persistido'}</p>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>Cerrar</Button>
        </div>
      }
    >
      {row ? (
        <div className="inventory-modal">
          <dl className="inventory-preview">
            <div><dt>Insumo</dt><dd>{row.ingredientName}</dd></div>
            <div><dt>Movimiento</dt><dd>{row.reasonLabel}</dd></div>
            <div><dt>Cantidad</dt><dd>{formatInventoryQty(row.quantity, row.unit)}</dd></div>
            <div><dt>Stock anterior</dt><dd>{formatInventoryQty(row.stockBefore, row.unit)}</dd></div>
            <div><dt>Stock resultante</dt><dd>{formatInventoryQty(row.stockAfter, row.unit)}</dd></div>
            <div><dt>Costo unitario registrado</dt><dd>{formatCurrency(row.unitCost)}</dd></div>
            <div><dt>Costo total registrado</dt><dd>{formatCurrency(row.totalCost)}</dd></div>
            <div><dt>Responsable</dt><dd>{row.userName || 'Proceso'}</dd></div>
            <div><dt>Origen</dt><dd>{row.document || '—'}</dd></div>
            <div><dt>Observación</dt><dd>{row.notes || '—'}</dd></div>
          </dl>
          <Can permission={PERMISSIONS.INVENTARIO_AJUSTAR}>
            {canReverse ? (
              <div className="inventory-modal">
                <Textarea
                  label="Motivo del reverso"
                  placeholder="Describe la corrección…"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
                {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (!notes.trim()) {
                      setError('El reverso requiere un motivo.')
                      return
                    }
                    mutation.mutate()
                  }}
                  disabled={mutation.isPending}
                  loading={mutation.isPending}
                >
                  Registrar reverso
                </Button>
              </div>
            ) : (
              <p className="inventory-footnote">
                {row.reason === 'REVERSAL' ? 'Este movimiento ya es un reverso.' : 'Este movimiento ya tiene un reverso o no admite corrección silenciosa.'}
              </p>
            )}
          </Can>
        </div>
      ) : null}
    </Modal>
  )
}

function Pager({
  page,
  totalPages,
  total,
  onPageChange,
  disabled,
}: {
  page: number
  totalPages: number
  total: number
  onPageChange: (page: number) => void
  disabled?: boolean
}) {
  if (total === 0) return null
  return (
    <div className="inventory-pager">
      <span>
        Página {page} de {totalPages} · {total} registro{total === 1 ? '' : 's'}
      </span>
      <div>
        <button type="button" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>
          Anterior
        </button>
        <button type="button" disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Siguiente
        </button>
      </div>
    </div>
  )
}
