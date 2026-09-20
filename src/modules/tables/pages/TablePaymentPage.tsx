import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Badge, Button, Select, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tableServicePath } from '@/constants/routes'
import { PaymentPanel } from '@/modules/tables/components/PaymentPanel/PaymentPanel'
import { useInvalidateTable, useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { paymentsService } from '@/modules/tables/services/payments.service'
import { settingsService } from '@/modules/settings/services/settings.service'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import type { Payment } from '@/modules/tables/types'
import {
  clearInflightPayment,
  readInflightPayment,
  saveInflightPayment,
} from '@/modules/tables/utils/paymentDraft'
import { sumMoney } from '@/modules/tables/utils/formatters'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import { ArrowLeft } from 'lucide-react'
import '@/styles/tables.css'

function chargeBadge(status: string, pendingBalance: number): { label: string; variant: 'warning' | 'info' | 'success' | 'default' } {
  if (status === 'PAID' || pendingBalance <= 0) {
    return { label: 'Cuenta pagada', variant: 'success' }
  }
  if (status === 'PARTIALLY_PAID') {
    return { label: 'Pago parcial', variant: 'warning' }
  }
  return { label: 'Por cobrar', variant: 'info' }
}

export function TablePaymentPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const serviceQuery = useTableServiceQuery(tableId)
  const invalidate = useInvalidateTable(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const setSelectedAccountId = useTablesUiStore((state) => state.setSelectedAccountId)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [lastPayments, setLastPayments] = useState<Payment[] | null>(null)

  const methodsQuery = useQuery({
    queryKey: queryKeys.tables.paymentMethods,
    queryFn: paymentsService.listMethods,
  })
  const restaurantQuery = useQuery({
    queryKey: queryKeys.settings.restaurant,
    queryFn: settingsService.getRestaurant,
  })

  const snapshot = serviceQuery.data
  const accounts = snapshot?.accounts.filter((account) => account.status !== 'CANCELLED') ?? []
  const account =
    accounts.find((item) => item.id === selectedAccountId) ??
    accounts.find((item) => item.pendingBalance > 0) ??
    accounts[0] ??
    null

  const payMutation = useMutation({
    mutationFn: paymentsService.register,
  })

  useEffect(() => {
    if (!account) return
    const inflight = readInflightPayment(account.id)
    if (!inflight) return
    void (async () => {
      try {
        const payments = await paymentsService.register(inflight)
        clearInflightPayment(account.id)
        setLastPayments(payments)
        const applied = sumMoney(payments.map((payment) => payment.amount))
        const change = sumMoney(payments.map((payment) => payment.changeAmount))
        setSuccess(
          `Cobro recuperado: ${formatCurrency(applied)}.${change > 0 ? ` Vuelto: ${formatCurrency(change)}.` : ''} La mesa sigue abierta.`,
        )
        await invalidate()
      } catch {
        setError('Hay un cobro pendiente de confirmar. Revisa el saldo e inténtalo de nuevo.')
      }
    })()
  }, [account?.id])

  const badge = useMemo(
    () => chargeBadge(account?.status ?? 'OPEN', account?.pendingBalance ?? 0),
    [account?.pendingBalance, account?.status],
  )

  if (serviceQuery.isLoading || methodsQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando cobro" />
  }

  if (!snapshot.session) {
    void navigate(tableServicePath(tableId))
    return null
  }

  return (
    <section className="tables-pay-page">
      <header className="tables-pay-page__header">
        <div>
          <button type="button" className="tables-link-back" onClick={() => void navigate(tableServicePath(tableId))}>
            <ArrowLeft size={16} aria-hidden /> Volver a la mesa
          </button>
          <h1>Registrar pago</h1>
          <p>
            Mesa {snapshot.table.code}
            {account ? ` · ${account.name}` : ''}
          </p>
        </div>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </header>

      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      {success ? <p className="tables-feedback tables-feedback--success">{success}</p> : null}

      {accounts.length > 1 ? (
        <div className="tables-pay-account-select">
          <Select
            label="Cuenta"
            value={account?.id ?? ''}
            onChange={(event) => {
              setSelectedAccountId(event.target.value)
              setError(null)
              setSuccess(null)
              setLastPayments(null)
            }}
            options={accounts.map((item) => ({
              value: item.id,
              label: `${item.name} · ${formatCurrency(item.pendingBalance)}`,
            }))}
          />
        </div>
      ) : null}

      {account && methodsQuery.data ? (
        <PaymentPanel
          key={`${account.id}-${account.paidAmount}`}
          account={account}
          tableCode={snapshot.table.code}
          methods={methodsQuery.data}
          existing={snapshot.payments.filter((payment) => payment.accountId === account.id)}
          orders={snapshot.orders}
          allocations={snapshot.allocations}
          currency={restaurantQuery.data?.currency ?? 'PEN'}
          currencySymbol={restaurantQuery.data?.currencySymbol ?? 'S/'}
          loading={payMutation.isPending}
          error={error}
          onSubmit={async (lines, idempotencyKey) => {
            setError(null)
            saveInflightPayment({ accountId: account.id, idempotencyKey, lines })
            try {
              const payments = await payMutation.mutateAsync({
                accountId: account.id,
                lines,
                idempotencyKey,
              })
              clearInflightPayment(account.id)
              setLastPayments(payments)
              const applied = sumMoney(payments.map((payment) => payment.amount))
              const change = sumMoney(payments.map((payment) => payment.changeAmount))
              const remaining = Math.max(0, account.pendingBalance - applied)
              setSuccess(
                remaining > 0
                  ? `Abono registrado: ${formatCurrency(applied)}. Saldo pendiente: ${formatCurrency(remaining)}.`
                  : `Pago registrado: ${formatCurrency(applied)}.${change > 0 ? ` Vuelto: ${formatCurrency(change)}.` : ''} La mesa sigue abierta.`,
              )
              await invalidate()
            } catch (err) {
              setError(getErrorMessage(err))
              throw err
            }
          }}
        />
      ) : (
        <p className="tables-card__meta">No hay una cuenta disponible para cobrar en esta mesa.</p>
      )}

      {lastPayments && lastPayments.length > 0 ? (
        <p className="tables-pay-page__foot">
          <Button variant="secondary" onClick={() => void navigate(tableServicePath(tableId))}>
            Volver a la mesa
          </Button>
        </p>
      ) : null}
    </section>
  )
}

function buildSuccess(payments: Payment[], previousPending: number): string {
  const applied = sumMoney(payments.map((payment) => payment.amount))
  const change = sumMoney(payments.map((payment) => payment.changeAmount))
  const remaining = Math.max(0, previousPending - applied)
  if (remaining > 0) {
    return `Abono registrado: ${formatCurrency(applied)}. Saldo pendiente: ${formatCurrency(remaining)}.`
  }
  return `Pago registrado: ${formatCurrency(applied)}.${change > 0 ? ` Vuelto: ${formatCurrency(change)}.` : ''} La mesa sigue abierta.`
}
