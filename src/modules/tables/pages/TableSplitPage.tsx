import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { Spinner } from '@/design-system'
import { tableServicePath } from '@/constants/routes'
import { SplitAccountPanel } from '@/modules/tables/components/SplitAccount/SplitAccountPanel'
import { TableServiceHeader } from '@/modules/tables/components/TableServiceHeader/TableServiceHeader'
import { useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { accountsService } from '@/modules/tables/services/accounts.service'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import { getErrorMessage } from '@/utils/errorHandler'
import { ArrowLeft } from 'lucide-react'
import '@/styles/tables.css'

export function TableSplitPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const serviceQuery = useTableServiceQuery(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const setSelectedAccountId = useTablesUiStore((state) => state.setSelectedAccountId)
  const [error, setError] = useState<string | null>(null)

  const snapshot = serviceQuery.data
  const sourceId =
    selectedAccountId && snapshot?.accounts.some((account) => account.id === selectedAccountId)
      ? selectedAccountId
      : snapshot?.accounts.find((account) => account.isGeneral)?.id ?? snapshot?.accounts[0]?.id ?? ''

  const splitMutation = useMutation({
    mutationFn: accountsService.split,
    onSuccess: async () => {
      await serviceQuery.refetch()
      void navigate(tableServicePath(tableId))
    },
  })

  if (serviceQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando división de cuenta" />
  }

  if (!snapshot.session || !sourceId) {
    void navigate(tableServicePath(tableId))
    return null
  }

  const items = snapshot.orders.flatMap((order) => order.items)

  return (
    <section className="tables-service tables-page tables-page--wide">
      <button type="button" className="tables-link-back" onClick={() => void navigate(tableServicePath(tableId))}>
        <ArrowLeft size={16} aria-hidden /> Volver a la mesa
      </button>
      <TableServiceHeader table={snapshot.table} session={snapshot.session} />
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      <div className="tables-panel">
        <h2 className="tables-panel__title">Dividir cuenta</h2>
        <SplitAccountPanel
          key={sourceId}
          accounts={snapshot.accounts}
          items={items}
          sourceAccountId={sourceId}
          loading={splitMutation.isPending}
          onSourceChange={setSelectedAccountId}
          onSplitProducts={async (payload) => {
            try {
              await splitMutation.mutateAsync({ strategy: 'BY_PRODUCTS', ...payload })
            } catch (err) {
              setError(getErrorMessage(err))
            }
          }}
          onSplitAmount={async (payload) => {
            try {
              await splitMutation.mutateAsync({ strategy: 'BY_AMOUNT', ...payload })
            } catch (err) {
              setError(getErrorMessage(err))
            }
          }}
          onSplitEqual={async (payload) => {
            try {
              await splitMutation.mutateAsync({ strategy: 'EQUAL_PARTS', ...payload })
            } catch (err) {
              setError(getErrorMessage(err))
            }
          }}
        />
      </div>
    </section>
  )
}
