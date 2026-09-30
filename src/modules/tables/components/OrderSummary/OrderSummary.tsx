import { Button } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import type { Account, AccountItemAllocation, Order } from '@/modules/tables/types'
import { accountAssignedLines } from '@/modules/tables/utils/accountLines'
import { formatCurrency } from '@/utils/formatCurrency'

interface OrderSummaryProps {
  account: Account | null
  accounts: Account[]
  orders: Order[]
  allocations: AccountItemAllocation[]
  taxPercent: number
  includeTaxInPrices: boolean
  busy?: boolean
  onPreBill: () => void
  onSplit: () => void
  onCharge: () => void
  onDiscardAccount: () => void
  onCloseTable: () => void
  canCloseTable: boolean
}

export function OrderSummary({
  account,
  accounts,
  orders,
  allocations,
  taxPercent,
  includeTaxInPrices,
  busy,
  onPreBill,
  onSplit,
  onCharge,
  onDiscardAccount,
  onCloseTable,
  canCloseTable,
}: OrderSummaryProps) {
  const assigned = account ? accountAssignedLines(account.id, orders, allocations) : []
  const tableTotal = accounts.reduce((sum, row) => sum + row.total, 0)
  const tablePending = accounts.reduce((sum, row) => sum + row.pendingBalance, 0)
  const showTableTotals = accounts.length > 1

  return (
    <section className="tables-billing__summary">
      <h2 className="tables-panel__title">Resumen de cuenta</h2>
      {!account ? (
        <p className="tables-card__meta">Selecciona una cuenta.</p>
      ) : (
        <>
          <p className="tables-billing__scope">Importes de {account.name}</p>
          {assigned.length > 0 ? (
            <ul className="tables-billing__assigned">
              {assigned.map((line) => (
                <li key={line.id}>
                  <span>
                    {line.quantity}× {line.name}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tables-card__meta">Sin productos asignados a esta cuenta.</p>
          )}
          <div className="tables-summary__rows">
            <div className="tables-summary__row">
              <span>Subtotal</span>
              <span>{formatCurrency(account.subtotal)}</span>
            </div>
            <div className="tables-summary__row">
              <span>IGV ({taxPercent}%){includeTaxInPrices ? ' incluido' : ''}</span>
              <span>{formatCurrency(account.taxAmount)}</span>
            </div>
            {account.serviceCharge > 0 ? (
              <div className="tables-summary__row">
                <span>Servicio</span>
                <span>{formatCurrency(account.serviceCharge)}</span>
              </div>
            ) : null}
            <div className="tables-summary__row">
              <span>Total</span>
              <span>{formatCurrency(account.total)}</span>
            </div>
            <div className="tables-summary__row">
              <span>Pagado</span>
              <span>{formatCurrency(account.paidAmount)}</span>
            </div>
          </div>
          <p className="tables-card__meta">Saldo por cobrar</p>
          <p className="tables-summary__total">{formatCurrency(account.pendingBalance)}</p>
          {showTableTotals ? (
            <p className="tables-card__meta">
              Total mesa {formatCurrency(tableTotal)} · Saldo mesa {formatCurrency(tablePending)}
            </p>
          ) : null}
          <div className="tables-summary__actions">
            <Can permission={PERMISSIONS.VENTAS_COBRAR}>
              <Button onClick={onCharge} disabled={busy || account.status === 'PAID' || account.pendingBalance <= 0}>
                Cobrar {formatCurrency(account.pendingBalance)}
              </Button>
            </Can>
            <Button variant="secondary" onClick={onPreBill} disabled={busy || account.total <= 0}>
              Generar pre-cuenta
            </Button>
            <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
              <Button variant="secondary" onClick={onSplit} disabled={busy || account.status === 'PAID' || account.total <= 0}>
                Dividir cuenta
              </Button>
            </Can>
            {!account.isGeneral ? (
              <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
                <Button variant="danger" onClick={onDiscardAccount} disabled={busy || account.status === 'PAID'}>
                  Descartar cuenta
                </Button>
              </Can>
            ) : null}
            <Can permission={PERMISSIONS.MESAS_SESION}>
              <Button variant="secondary" onClick={onCloseTable} disabled={busy || !canCloseTable}>
                Cerrar y liberar mesa
              </Button>
            </Can>
          </div>
          <p className="tables-card__meta">
            {canCloseTable ? 'Puedes cerrar y liberar la mesa.' : 'Disponible al saldar todas las cuentas.'}
          </p>
        </>
      )}
    </section>
  )
}
