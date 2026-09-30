import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button, Input, Modal, Select } from '@/design-system'
import type {
  Account,
  AccountItemAllocation,
  Order,
  Payment,
  PaymentLinePayload,
  PaymentMethodRef,
} from '@/modules/tables/types'
import { accountAssignedLines } from '@/modules/tables/utils/accountLines'
import {
  cashQuickAmounts,
  createPaymentLine,
  formatMoneyInput,
  hasPaymentDraftIssues,
  isTypingMoney,
  lineAppliedAmount,
  methodById,
  newIdempotencyKey,
  summarizePaymentDraft,
  toPaymentPayload,
  validatePaymentDraft,
  type PaymentDraftLine,
} from '@/modules/tables/utils/paymentDraft'
import { formatCurrency } from '@/utils/formatCurrency'
import { formatDate } from '@/utils/formatDate'
import { formatTime } from '@/utils/formatTime'
import { getErrorMessage } from '@/utils/errorHandler'
import { ChevronDown, Plus } from 'lucide-react'

interface PaymentPanelProps {
  account: Account
  tableCode: string
  methods: PaymentMethodRef[]
  existing: Payment[]
  orders: Order[]
  allocations: AccountItemAllocation[]
  currency: string
  currencySymbol: string
  loading?: boolean
  error?: string | null
  onSubmit: (lines: PaymentLinePayload[], idempotencyKey: string) => Promise<void>
}

function moneyLabel(amount: number): string {
  return formatCurrency(Number.isFinite(amount) ? amount : 0)
}

export function PaymentPanel({
  account,
  tableCode,
  methods,
  existing,
  orders,
  allocations,
  currency,
  currencySymbol,
  loading,
  error,
  onSubmit,
}: PaymentPanelProps) {
  const [lines, setLines] = useState<PaymentDraftLine[]>(() => [
    createPaymentLine(methods[0]?.id ?? '', account.pendingBalance),
  ])
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewKey, setReviewKey] = useState<string | null>(null)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [showConsumption, setShowConsumption] = useState(false)
  const [attempted, setAttempted] = useState(false)

  const methodMap = useMemo(() => new Map(methods.map((method) => [method.id, method])), [methods])
  const totals = summarizePaymentDraft(lines, methods, account.pendingBalance)
  const issues = validatePaymentDraft(lines, methods, account.pendingBalance)
  const consumption = accountAssignedLines(account.id, orders, allocations)
  const quickAmounts = cashQuickAmounts(currency, currencySymbol)
  const isPartial = totals.applied > 0 && totals.remainingAfter > 0
  const reviewLabel = isPartial ? 'Revisar abono' : 'Revisar pago'
  const confirmLabel = isPartial ? 'Confirmar abono' : 'Confirmar pago'
  const canCharge = account.pendingBalance > 0 && methods.length > 0

  useEffect(() => {
    if (!reviewOpen) return
    if (account.pendingBalance <= 0) {
      setReviewOpen(false)
      setReviewKey(null)
    }
  }, [account.pendingBalance, reviewOpen])

  function updateLine(key: string, patch: Partial<PaymentDraftLine>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))
    setReviewOpen(false)
    setReviewKey(null)
  }

  function openReview() {
    setAttempted(true)
    setReviewError(null)
    if (hasPaymentDraftIssues(issues) || totals.applied <= 0) {
      return
    }
    setReviewKey(newIdempotencyKey())
    setReviewOpen(true)
  }

  async function confirmReview() {
    if (!reviewKey || loading) return
    setReviewError(null)
    try {
      await onSubmit(toPaymentPayload(lines, methods), reviewKey)
      setReviewOpen(false)
      setReviewKey(null)
      setAttempted(false)
    } catch (err) {
      setReviewError(getErrorMessage(err))
    }
  }

  if (!canCharge) {
    return (
      <div className="tables-pay">
        <section className="tables-pay-card">
          <h2 className="tables-pay-card__title">¿Cómo paga el cliente?</h2>
          <p className="tables-pay-card__hint">Esta cuenta no tiene saldo pendiente.</p>
          {existing.length > 0 ? <PaymentHistory payments={existing} /> : null}
        </section>
        <PaymentSummary
          account={account}
          totals={totals}
          consumption={consumption}
          showConsumption={showConsumption}
          onToggleConsumption={() => setShowConsumption((value) => !value)}
          disabled
        />
      </div>
    )
  }

  return (
    <div className="tables-pay">
      <div className="tables-pay__main">
        <section className="tables-pay-card">
          <div className="tables-pay-card__head">
            <div>
              <h2 className="tables-pay-card__title">¿Cómo paga el cliente?</h2>
              <p className="tables-pay-card__hint">Puedes combinar métodos o registrar un abono.</p>
            </div>
            <span className="tables-pay-card__currency">{currency || 'PEN'}</span>
          </div>

          {lines.map((line, index) => {
            const method = methodMap.get(line.paymentMethodId)
            const amountError = attempted ? issues.lines[`${line.key}-amount`] : undefined
            const receivedError = attempted ? issues.lines[`${line.key}-received`] : undefined
            const referenceError = attempted ? issues.lines[`${line.key}-reference`] : undefined
            return (
              <article className="tables-pay-method" key={line.key}>
                <div className="tables-pay-method__top">
                  <h3>Pago {index + 1}</h3>
                  {lines.length > 1 ? (
                    <button
                      type="button"
                      className="tables-pay-method__remove"
                      onClick={() => {
                        setLines((current) => current.filter((row) => row.key !== line.key))
                        setReviewOpen(false)
                        setReviewKey(null)
                      }}
                    >
                      Quitar
                    </button>
                  ) : null}
                </div>
                <Select
                  label="Método"
                  value={line.paymentMethodId}
                  options={methods.map((item) => ({ value: item.id, label: item.name }))}
                  onChange={(event) => {
                    const next = methodById(methods, event.target.value)
                    updateLine(line.key, {
                      paymentMethodId: event.target.value,
                      receivedInput: next?.allowsChange ? line.receivedInput || line.amountInput : line.amountInput,
                      reference: next?.allowsChange ? '' : line.reference,
                    })
                  }}
                />
                <div className="tables-pay-method__fields">
                  <Input
                    label="Monto a aplicar"
                    inputMode="decimal"
                    autoComplete="off"
                    value={line.amountInput}
                    error={amountError}
                    onChange={(event) => {
                      const value = event.target.value
                      if (!isTypingMoney(value)) return
                      updateLine(line.key, {
                        amountInput: value,
                        receivedInput: method?.allowsChange ? line.receivedInput : value,
                      })
                    }}
                  />
                  {method?.allowsChange ? (
                    <Input
                      label="Recibido del cliente"
                      inputMode="decimal"
                      autoComplete="off"
                      value={line.receivedInput}
                      error={receivedError}
                      onChange={(event) => {
                        const value = event.target.value
                        if (!isTypingMoney(value)) return
                        updateLine(line.key, { receivedInput: value })
                      }}
                    />
                  ) : (
                    <Input
                      label={method?.requiresReference ? 'Referencia / operación' : 'Referencia / operación (opcional)'}
                      value={line.reference}
                      error={referenceError}
                      placeholder="Ej.: 004521"
                      autoComplete="off"
                      onChange={(event) => updateLine(line.key, { reference: event.target.value })}
                    />
                  )}
                </div>
                {method?.allowsChange ? (
                  <div className="tables-pay-quick">
                    <button
                      type="button"
                      className="tables-pay-quick__btn"
                      onClick={() => updateLine(line.key, { receivedInput: line.amountInput || formatMoneyInput(0) })}
                    >
                      Exacto
                    </button>
                    {quickAmounts.map((amount) => (
                      <button
                        type="button"
                        className="tables-pay-quick__btn"
                        key={amount}
                        onClick={() => updateLine(line.key, { receivedInput: formatMoneyInput(amount) })}
                      >
                        {formatCurrency(amount)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="tables-pay-method__note">
                    Registra el pago después de verificarlo en el POS o la aplicación. Este registro es manual, no una
                    transacción de pasarela.
                  </p>
                )}
              </article>
            )
          })}

          {attempted && issues.form ? <p className="tables-feedback tables-feedback--error">{issues.form}</p> : null}

          <button
            type="button"
            className="tables-pay-add"
            onClick={() => {
              const leftover = totals.remainingAfter > 0 ? totals.remainingAfter : 0
              setLines((current) => [...current, createPaymentLine(methods[0]?.id ?? '', leftover)])
              setReviewOpen(false)
              setReviewKey(null)
            }}
          >
            <Plus size={16} aria-hidden /> Agregar otro método
          </button>

          {existing.length > 0 ? <PaymentHistory payments={existing} /> : null}
        </section>
      </div>

      <PaymentSummary
        account={account}
        totals={totals}
        consumption={consumption}
        showConsumption={showConsumption}
        onToggleConsumption={() => setShowConsumption((value) => !value)}
        action={
          <Button size="lg" disabled={totals.applied <= 0} onClick={openReview}>
            {reviewLabel} · {moneyLabel(totals.applied)}
          </Button>
        }
        note="Registrar el pago no libera automáticamente la mesa."
      />

      <Modal
        open={reviewOpen}
        onClose={() => {
          if (loading) return
          setReviewOpen(false)
        }}
        closeDisabled={Boolean(loading)}
        className="tables-pay-review-modal"
        title="Confirmar pago"
        description={`${tableCode} · ${account.name}`}
        footer={
          <div className="tables-pay-review__actions">
            <Button variant="ghost" disabled={loading} onClick={() => setReviewOpen(false)}>
              Volver a editar
            </Button>
            <Button loading={loading} onClick={() => void confirmReview()}>
              {confirmLabel} · {moneyLabel(totals.applied)}
            </Button>
          </div>
        }
      >
        <div className="tables-pay-review">
          {lines.map((line) => {
            const method = methodMap.get(line.paymentMethodId)
            const amount = lineAppliedAmount(line) ?? 0
            return (
              <div className="tables-summary__row" key={line.key}>
                <span>{method?.name ?? 'Método'}</span>
                <strong>{moneyLabel(amount)}</strong>
              </div>
            )
          })}
          <div className="tables-summary__row">
            <span>Vuelto en efectivo</span>
            <span>{moneyLabel(totals.cashChange)}</span>
          </div>
          <div className="tables-summary__row">
            <span>Saldo restante</span>
            <span>{moneyLabel(totals.remainingAfter)}</span>
          </div>
          {totals.cashReceived > 0 ? (
            <p className="tables-pay-card__hint">Efectivo recibido: {moneyLabel(totals.cashReceived)}</p>
          ) : null}
          {reviewError ? <p className="tables-feedback tables-feedback--error">{reviewError}</p> : null}
          {error && reviewOpen ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
        </div>
      </Modal>
    </div>
  )
}

function PaymentHistory({ payments }: { payments: Payment[] }) {
  return (
    <div className="tables-pay-history">
      <h3 className="tables-pay-history__title">Pagos registrados</h3>
      <ul>
        {payments.map((payment) => (
          <li key={payment.id}>
            <div>
              <strong>{payment.paymentMethodName}</strong>
              <span>
                {formatDate(payment.createdAt)} {formatTime(payment.createdAt)}
                {payment.userName ? ` · ${payment.userName}` : ''}
                {payment.reference ? ` · ${payment.reference}` : ''}
              </span>
            </div>
            <strong>{moneyLabel(payment.amount)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PaymentSummary({
  account,
  totals,
  consumption,
  showConsumption,
  onToggleConsumption,
  action,
  note,
  disabled,
}: {
  account: Account
  totals: ReturnType<typeof summarizePaymentDraft>
  consumption: Array<{ id: string; name: string; quantity: number; amount: number }>
  showConsumption: boolean
  onToggleConsumption: () => void
  action?: ReactNode
  note?: string
  disabled?: boolean
}) {
  return (
    <aside className="tables-pay-summary">
      <p className="tables-pay-summary__kicker">Saldo actual de la cuenta</p>
      <p className="tables-pay-summary__balance">{moneyLabel(account.pendingBalance)}</p>
      <div className="tables-summary__rows">
        <div className="tables-summary__row">
          <span>Total de la cuenta</span>
          <span>{moneyLabel(account.total)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Pagos registrados</span>
          <span>{moneyLabel(account.paidAmount)}</span>
        </div>
        <div className="tables-summary__row tables-pay-summary__projected">
          <span>A pagar ahora</span>
          <strong>{moneyLabel(totals.applied)}</strong>
        </div>
        <div className="tables-summary__row tables-pay-summary__projected">
          <span>Saldo después del pago</span>
          <span>{moneyLabel(totals.remainingAfter)}</span>
        </div>
      </div>
      <div className="tables-pay-summary__cash">
        <div className="tables-summary__row">
          <span>Efectivo recibido</span>
          <span>{moneyLabel(totals.cashReceived)}</span>
        </div>
        <div className="tables-summary__row">
          <span>Vuelto en efectivo</span>
          <span className={totals.cashChange > 0 ? 'tables-pay-summary__change' : undefined}>
            {totals.cashChange > 0 ? moneyLabel(totals.cashChange) : '—'}
          </span>
        </div>
      </div>
      {action && !disabled ? <div className="tables-pay-summary__action">{action}</div> : null}
      {note ? <p className="tables-pay-card__hint">{note}</p> : null}
      <button type="button" className="tables-pay-summary__toggle" onClick={onToggleConsumption}>
        <ChevronDown size={16} aria-hidden /> Ver consumo de la cuenta
      </button>
      {showConsumption ? (
        <ul className="tables-pay-summary__items">
          {consumption.map((item) => (
            <li key={item.id}>
              {item.quantity} × {item.name} · {moneyLabel(item.amount)}
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  )
}
