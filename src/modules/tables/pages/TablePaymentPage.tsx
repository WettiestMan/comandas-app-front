import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button, Select, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tableServicePath } from '@/constants/routes'
import { PaymentPanel } from '@/modules/tables/components/PaymentPanel/PaymentPanel'
import { TableServiceHeader } from '@/modules/tables/components/TableServiceHeader/TableServiceHeader'
import { useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { paymentsService } from '@/modules/tables/services/payments.service'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import { getErrorMessage } from '@/utils/errorHandler'
import { ArrowLeft } from 'lucide-react'
import '@/styles/tables.css'

export function TablePaymentPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const serviceQuery = useTableServiceQuery(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const setSelectedAccountId = useTablesUiStore((state) => state.setSelectedAccountId)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const methodsQuery = useQuery({
    queryKey: queryKeys.tables.paymentMethods,
    queryFn: paymentsService.listMethods,
  })

  const snapshot = serviceQuery.data
  const payable = snapshot?.accounts.filter((account) => account.status !== 'CANCELLED' && account.pendingBalance > 0) ?? []
  const account =
    payable.find((item) => item.id === selectedAccountId) ?? payable[0] ?? snapshot?.accounts[0] ?? null

  const payMutation = useMutation({
    mutationFn: paymentsService.register,
    onSuccess: async () => {
      setSuccess('Pago registrado.')
      await serviceQuery.refetch()
    },
  })

  if (serviceQuery.isLoading || methodsQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando cobro" />
  }

  if (!snapshot.session) {
    void navigate(tableServicePath(tableId))
    return null
  }

  return (
    <section className="tables-service tables-page">
      <button type="button" className="tables-link-back" onClick={() => void navigate(tableServicePath(tableId))}>
        <ArrowLeft size={16} aria-hidden /> Volver a la mesa
      </button>
      <TableServiceHeader table={snapshot.table} session={snapshot.session} />
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      {success ? <p className="tables-feedback tables-feedback--success">{success}</p> : null}
      <div className="tables-panel">
        <h2 className="tables-panel__title">Registrar pago</h2>
        {snapshot.accounts.length > 1 ? (
          <div style={{ margin: '1rem 0' }}>
            <Select
              label="Cuenta"
              value={account?.id ?? ''}
              onChange={(event) => setSelectedAccountId(event.target.value)}
              options={snapshot.accounts
                .filter((item) => item.status !== 'CANCELLED')
                .map((item) => ({ value: item.id, label: item.name }))}
            />
          </div>
        ) : null}
        {account && methodsQuery.data ? (
          <PaymentPanel
            key={account.id}
            account={account}
            methods={methodsQuery.data}
            existing={snapshot.payments.filter((payment) => payment.accountId === account.id)}
            loading={payMutation.isPending}
            onSubmit={async (lines) => {
              try {
                await payMutation.mutateAsync({ accountId: account.id, lines })
              } catch (err) {
                setError(getErrorMessage(err))
                setSuccess(null)
              }
            }}
          />
        ) : (
          <p className="tables-card__meta">No hay saldo pendiente en esta mesa.</p>
        )}
        <div style={{ marginTop: '1rem' }}>
          <Button variant="secondary" onClick={() => void navigate(tableServicePath(tableId))}>
            Volver a la mesa
          </Button>
        </div>
      </div>
    </section>
  )
}
