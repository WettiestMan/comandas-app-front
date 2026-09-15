import { Button, Input, Select } from '@/design-system'
import type { Account, Payment, PaymentLinePayload, PaymentMethodRef } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { money, sumMoney } from '@/modules/tables/utils/formatters'
import { useMemo, useState } from 'react'

interface PaymentLineState extends PaymentLinePayload {
  key: string
}

interface PaymentPanelProps {
  account: Account
  methods: PaymentMethodRef[]
  existing: Payment[]
  loading?: boolean
  onSubmit: (lines: PaymentLinePayload[]) => Promise<void>
}

export function PaymentPanel({ account, methods, existing, loading, onSubmit }: PaymentPanelProps) {
  const [lines, setLines] = useState<PaymentLineState[]>([
    {
      key: 'line-1',
      paymentMethodId: methods[0]?.id ?? '',
      amount: account.pendingBalance,
      receivedAmount: account.pendingBalance,
      reference: '',
    },
  ])

  const tendered = sumMoney(lines.map((line) => Number(line.amount) || 0))
  const received = sumMoney(lines.map((line) => Number(line.receivedAmount ?? line.amount) || 0))
  const remaining = money(Math.max(0, account.pendingBalance - tendered))
  const change = money(Math.max(0, received - tendered))

  const methodMap = useMemo(() => new Map(methods.map((method) => [method.id, method])), [methods])

  return (
    <div>
      <div className="tables-summary__rows">
        <div className="tables-summary__row">
          <span>Cuenta</span>
          <strong>{account.name}</strong>
        </div>
        <div className="tables-summary__row">
          <span>Total</span>
          <span>{formatCurrency(account.total)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Pagado</span>
          <span>{formatCurrency(account.paidAmount)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Pendiente</span>
          <strong>{formatCurrency(account.pendingBalance)}</strong>
        </div>
      </div>

      {existing.length > 0 ? (
        <div style={{ margin: '1rem 0' }}>
          <h3 className="tables-panel__title">Pagos registrados</h3>
          {existing.map((payment) => (
            <div className="tables-summary__row" key={payment.id}>
              <span>{payment.paymentMethodName}</span>
              <span>{formatCurrency(payment.amount)}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="tables-pay-lines" style={{ marginTop: '1rem' }}>
        {lines.map((line) => {
          const method = methodMap.get(line.paymentMethodId)
          return (
            <div className="tables-pay-line" key={line.key}>
              <Select
                label="Método"
                value={line.paymentMethodId}
                options={methods.map((item) => ({ value: item.id, label: item.name }))}
                onChange={(event) =>
                  setLines((current) =>
                    current.map((row) =>
                      row.key === line.key ? { ...row, paymentMethodId: event.target.value } : row,
                    ),
                  )
                }
              />
              <Input
                label="Monto"
                type="number"
                min={0}
                step="0.1"
                value={line.amount}
                onChange={(event) =>
                  setLines((current) =>
                    current.map((row) =>
                      row.key === line.key ? { ...row, amount: Number(event.target.value) } : row,
                    ),
                  )
                }
              />
              {method?.allowsChange ? (
                <Input
                  label="Recibido"
                  type="number"
                  min={0}
                  step="0.1"
                  value={line.receivedAmount ?? line.amount}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((row) =>
                        row.key === line.key ? { ...row, receivedAmount: Number(event.target.value) } : row,
                      ),
                    )
                  }
                />
              ) : (
                <Input
                  label="Referencia"
                  value={line.reference ?? ''}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((row) =>
                        row.key === line.key ? { ...row, reference: event.target.value } : row,
                      ),
                    )
                  }
                />
              )}
            </div>
          )
        })}
      </div>

      <div style={{ margin: '1rem 0' }}>
        <Button
          variant="secondary"
          onClick={() =>
            setLines((current) => [
              ...current,
              {
                key: `line-${current.length + 1}`,
                paymentMethodId: methods[0]?.id ?? '',
                amount: remaining,
                receivedAmount: remaining,
                reference: '',
              },
            ])
          }
        >
          + Agregar método de pago
        </Button>
      </div>

      <div className="tables-summary__rows">
        <div className="tables-summary__row">
          <span>Total a pagar ahora</span>
          <span>{formatCurrency(tendered)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Total recibido</span>
          <span>{formatCurrency(received)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Saldo pendiente</span>
          <span>{formatCurrency(remaining)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Vuelto</span>
          <span>{formatCurrency(change)}</span>
        </div>
      </div>

      <Button
        size="lg"
        loading={loading}
        disabled={tendered <= 0}
        onClick={() => void onSubmit(lines)}
      >
        Confirmar pago
      </Button>
    </div>
  )
}
