import { useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tableCatalogPath, tableServicePath } from '@/constants/routes'
import { useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { ordersService } from '@/modules/tables/services/orders.service'
import { isDraftOrder } from '@/modules/tables/utils/orderStatus'
import { draftCatalogConflicts } from '@/modules/tables/utils/draftCatalogChecks'
import { ORDER_DELIVERY_HELP, ORDER_DELIVERY_LABELS, effectiveOrderServiceMode, parseOrderServiceMode } from '@/modules/tables/utils/orderDelivery'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import { sumMoney } from '@/modules/tables/utils/formatters'
import { ArrowLeft } from 'lucide-react'
import '@/styles/tables.css'

export function TableConfirmPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const serviceQuery = useTableServiceQuery(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const [error, setError] = useState<string | null>(null)
  const sendingRef = useRef(false)

  const queryClient = useQueryClient()
  const catalogQuery = useQuery({
    queryKey: queryKeys.tables.catalog,
    queryFn: ordersService.getCatalog,
  })
  const snapshot = serviceQuery.data
  const draft = snapshot?.orders.find(isDraftOrder)
  const account =
    snapshot?.accounts.find((item) => item.id === selectedAccountId) ??
    snapshot?.accounts.find((item) => item.isGeneral) ??
    snapshot?.accounts[0]
  const items = useMemo(() => draft?.items.filter((item) => item.status === 'DRAFT') ?? [], [draft])
  const requestedMode = parseOrderServiceMode(
    location.state && typeof location.state === 'object' && 'serviceMode' in location.state
      ? String((location.state as { serviceMode?: string }).serviceMode)
      : null,
  )
  const serviceMode = requestedMode ?? effectiveOrderServiceMode(draft, snapshot?.session)
  const inherited = !requestedMode && !draft?.serviceMode

  const sendMutation = useMutation({
    mutationFn: () => ordersService.send(draft?.id as string, { serviceMode }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tables.service(tableId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tables.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.pass }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.events }),
      ])
      navigate(tableServicePath(tableId))
    },
  })

  async function confirmAndSend() {
    if (sendingRef.current || sendMutation.isPending) {
      return
    }
    setError(null)
    if (!snapshot?.session || snapshot.session.status !== 'OPEN') {
      setError('La mesa ya no está abierta.')
      return
    }
    if (!draft || items.length === 0) {
      setError('No hay productos para enviar.')
      return
    }
    if (catalogQuery.data) {
      const conflicts = draftCatalogConflicts(items, catalogQuery.data)
      if (conflicts.length > 0) {
        setError(conflicts.join(' '))
        void catalogQuery.refetch()
        void serviceQuery.refetch()
        return
      }
    }
    sendingRef.current = true
    try {
      await sendMutation.mutateAsync()
    } catch (err) {
      sendingRef.current = false
      setError(getErrorMessage(err))
    }
  }

  if (serviceQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando confirmación" />
  }

  if (!snapshot.session || !draft || items.length === 0) {
    void navigate(tableCatalogPath(tableId))
    return null
  }

  const units = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <section className="tables-service tables-page">
      <button type="button" className="tables-link-back" onClick={() => void navigate(tableCatalogPath(tableId))}>
        <ArrowLeft size={16} aria-hidden /> Seguir editando
      </button>
      <header className="tables-service__header">
        <div className="tables-service__intro">
          <h1 className="tables-service__title">Revisar pedido</h1>
          <p className="tables-service__meta">
            Mesa {snapshot.table.code} · {account?.name ?? 'Cuenta'} · {sessionWaiter(snapshot.session.waiterName)}
          </p>
        </div>
        <Badge variant="info">Atención abierta</Badge>
      </header>
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      <div className="tables-panel">
        <h2 className="tables-panel__title">Confirmar y enviar a cocina</h2>
        <p className="tables-card__meta">
          {snapshot.table.code} · {account?.name ?? 'Cuenta'} · {units} unidad{units === 1 ? '' : 'es'}
        </p>
        <p className="tables-card__meta">
          Entrega: {ORDER_DELIVERY_LABELS[serviceMode]}
          {inherited ? ' · Heredada de la mesa' : ' · Solo esta comanda'}
        </p>
        <p className="tables-item__meta">{ORDER_DELIVERY_HELP[serviceMode]}</p>
        {items.map((item) => (
          <div className="tables-summary__row" key={item.id}>
            <div>
              <strong>
                {item.quantity}× {item.productName}
              </strong>
              <p className="tables-item__meta">
                {item.kitchenAreaName}
                {item.modifiers.length > 0 ? ` · ${item.modifiers.map((modifier) => modifier.optionName).join(', ')}` : ''}
                {item.removedIngredients.length > 0 ? ` · ${item.removedIngredients.join(', ')}` : ''}
                {item.notes ? ` · ${item.notes}` : ''}
              </p>
              {item.allergenIds.length > 0 ? (
                <p className="tables-current__allergy">
                  Alergia declarada:{' '}
                  {item.allergenIds
                    .map((id) => catalogQuery.data?.allergens.find((allergen) => allergen.id === id)?.name ?? id)
                    .join(', ')}
                </p>
              ) : null}
            </div>
            <span>{formatCurrency(item.lineTotal)}</span>
          </div>
        ))}
        <p className="tables-summary__total">{formatCurrency(sumMoney(items.map((item) => item.lineTotal)))}</p>
        <p className="tables-item__meta">
          {snapshot.includeTaxInPrices ? 'Impuestos incluidos' : `IGV (${snapshot.taxPercent}%) no incluido`}
        </p>
        <div className="tables-service__actions">
          <Button variant="secondary" onClick={() => void navigate(tableCatalogPath(tableId))} disabled={sendMutation.isPending}>
            Seguir editando
          </Button>
          <Button loading={sendMutation.isPending} disabled={sendMutation.isPending} onClick={() => void confirmAndSend()}>
            Confirmar y enviar a cocina
          </Button>
        </div>
      </div>
    </section>
  )
}

function sessionWaiter(name: string): string {
  return name ? `Mesero: ${name}` : 'Mesero'
}
