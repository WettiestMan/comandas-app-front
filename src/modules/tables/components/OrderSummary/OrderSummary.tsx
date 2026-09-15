import { Button } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import type { Account } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { ACCOUNT_STATUS_LABELS } from '@/modules/tables/constants/labels'

interface OrderSummaryProps {
  account: Account | null
  taxPercent: number
  includeTaxInPrices: boolean
  onPreBill: () => void
  onSplit: () => void
  onCharge: () => void
  onCloseTable: () => void
  canCloseTable: boolean
}

export function OrderSummary({
  account,
  taxPercent,
  includeTaxInPrices,
  onPreBill,
  onSplit,
  onCharge,
  onCloseTable,
  canCloseTable,
}: OrderSummaryProps) {
  return (
    <aside className="tables-panel">
      <div className="tables-panel__header">
        <h2 className="tables-panel__title">Resumen de cuenta</h2>
      </div>
      {!account ? (
        <p className="tables-card__meta">Selecciona una cuenta.</p>
      ) : (
        <>
          <p className="tables-account__name">{account.name}</p>
          <p className="tables-card__meta">{ACCOUNT_STATUS_LABELS[account.status]}</p>
          <div className="tables-summary__rows" style={{ marginTop: '1rem' }}>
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
              <span>Pagado</span>
              <span>{formatCurrency(account.paidAmount)}</span>
            </div>
          </div>
          <p className="tables-summary__total">{formatCurrency(account.total)}</p>
          <p className="tables-card__meta">Saldo {formatCurrency(account.pendingBalance)}</p>
          <div className="tables-summary__actions">
            <Button variant="secondary" onClick={onPreBill} disabled={account.total <= 0}>
              Generar pre-cuenta
            </Button>
            <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
              <Button variant="secondary" onClick={onSplit} disabled={account.status === 'PAID' || account.total <= 0}>
                Dividir cuenta
              </Button>
            </Can>
            <Can permission={PERMISSIONS.VENTAS_COBRAR}>
              <Button onClick={onCharge} disabled={account.status === 'PAID' || account.pendingBalance <= 0}>
                Cobrar
              </Button>
            </Can>
            <Can permission={PERMISSIONS.MESAS_SESION}>
              <Button variant={canCloseTable ? 'primary' : 'secondary'} onClick={onCloseTable} disabled={!canCloseTable}>
                Cerrar y liberar mesa
              </Button>
            </Can>
          </div>
        </>
      )}
    </aside>
  )
}
