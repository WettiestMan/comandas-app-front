import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tableCatalogPath, tableServicePath } from '@/constants/routes'
import { TableServiceHeader } from '@/modules/tables/components/TableServiceHeader/TableServiceHeader'
import { useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { ordersService } from '@/modules/tables/services/orders.service'
import { isDraftOrder } from '@/modules/tables/utils/orderStatus'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import { CATALOG_ALLERGENS } from '@/modules/tables/constants/catalog'
import { sumMoney } from '@/modules/tables/utils/formatters'
import '@/styles/tables.css'

export function TableConfirmPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const serviceQuery = useTableServiceQuery(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const [error, setError] = useState<string | null>(null)

  const queryClient = useQueryClient()
  const snapshot = serviceQuery.data
  const draft = snapshot?.orders.find(isDraftOrder)
  const account = snapshot?.accounts.find((item) => item.id === selectedAccountId) ?? snapshot?.accounts[0]
  const items = useMemo(
    () => draft?.items.filter((item) => item.status === 'DRAFT') ?? [],
    [draft],
  )
  const destinations = useMemo(() => {
    const map = new Map<string, string>()
    for (const item of items) {
      map.set(item.kitchenAreaId, item.kitchenAreaName)
    }
    return [...map.values()]
  }, [items])

  const sendMutation = useMutation({
    mutationFn: () => ordersService.send(draft?.id as string),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tables.service(tableId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tables.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board }),
      ])
      navigate(tableServicePath(tableId))
    },
  })

  if (serviceQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando confirmación" />
  }

  if (!snapshot.session || !draft || items.length === 0) {
    void navigate(tableCatalogPath(tableId))
    return null
  }

  return (
    <section className="tables-service tables-page">
      <TableServiceHeader table={snapshot.table} session={snapshot.session} />
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      <div className="tables-panel">
        <h2 className="tables-panel__title">Confirmar comanda</h2>
        <p className="tables-card__meta">
          {snapshot.table.code} · {account?.name ?? 'Cuenta'} · {items.length} producto{items.length === 1 ? '' : 's'}
        </p>
        <div className="tables-destinations" style={{ margin: '0.75rem 0 1rem' }}>
          {destinations.map((name) => (
            <Badge key={name} variant="info">
              {name}
            </Badge>
          ))}
        </div>
        {items.map((item) => (
          <div className="tables-summary__row" key={item.id} style={{ padding: '0.55rem 0', borderTop: '1px solid var(--color-border)' }}>
            <div>
              <strong>
                {item.quantity}× {item.productName}
              </strong>
              <p className="tables-item__meta">
                {item.kitchenAreaName}
                {item.modifiers.length > 0 ? ` · ${item.modifiers.map((modifier) => modifier.optionName).join(', ')}` : ''}
                {item.removedIngredients.length > 0 ? ` · ${item.removedIngredients.join(', ')}` : ''}
                {item.allergenIds.length > 0
                  ? ` · Alergias: ${item.allergenIds
                      .map((id) => CATALOG_ALLERGENS.find((allergen) => allergen.id === id)?.name)
                      .filter(Boolean)
                      .join(', ')}`
                  : ''}
                {item.notes ? ` · ${item.notes}` : ''}
              </p>
            </div>
            <span>{formatCurrency(item.lineTotal)}</span>
          </div>
        ))}
        <p className="tables-summary__total">{formatCurrency(sumMoney(items.map((item) => item.lineTotal)))}</p>
        <div className="tables-service__actions">
          <Button variant="secondary" onClick={() => void navigate(tableCatalogPath(tableId))}>
            Volver a editar
          </Button>
          <Button
            loading={sendMutation.isPending}
            onClick={() => {
              void sendMutation.mutateAsync().catch((err) => setError(getErrorMessage(err)))
            }}
          >
            Confirmar y enviar a cocina
          </Button>
        </div>
      </div>
    </section>
  )
}
