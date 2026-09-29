import type { PaymentLinePayload, PaymentMethodRef } from '@/modules/tables/types'
import { money, sumMoney } from '@/modules/tables/utils/formatters'

export interface PaymentDraftLine {
  key: string
  paymentMethodId: string
  amountInput: string
  receivedInput: string
  reference: string
}

export interface PaymentDraftTotals {
  applied: number
  cashApplied: number
  cashReceived: number
  cashChange: number
  remainingAfter: number
  coversBalance: boolean
}

export interface PaymentDraftIssue {
  form?: string
  lines: Record<string, string>
}

const AMOUNT_PATTERN = /^\d+([.,]\d{0,2})?$/

export function createPaymentLine(methodId: string, amount: number): PaymentDraftLine {
  const value = formatMoneyInput(Math.max(0, money(amount)))
  return {
    key: `line-${crypto.randomUUID()}`,
    paymentMethodId: methodId,
    amountInput: value,
    receivedInput: value,
    reference: '',
  }
}

export function formatMoneyInput(value: number): string {
  if (!Number.isFinite(value)) return ''
  return money(value).toFixed(2)
}

export function parseMoneyInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s/g, '').replace(',', '.')
  if (trimmed === '' || trimmed === '.') return null
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return null
  return money(parsed)
}

export function isTypingMoney(raw: string): boolean {
  const trimmed = raw.trim().replace(/\s/g, '')
  if (trimmed === '') return true
  return AMOUNT_PATTERN.test(trimmed)
}

export function methodById(
  methods: PaymentMethodRef[],
  id: string,
): PaymentMethodRef | undefined {
  return methods.find((method) => method.id === id)
}

export function lineAppliedAmount(line: PaymentDraftLine): number | null {
  return parseMoneyInput(line.amountInput)
}

export function lineReceivedAmount(line: PaymentDraftLine, method: PaymentMethodRef | undefined): number | null {
  if (!method?.allowsChange) {
    return lineAppliedAmount(line)
  }
  const received = parseMoneyInput(line.receivedInput)
  if (received === null) {
    return lineAppliedAmount(line)
  }
  return received
}

export function lineChangeAmount(applied: number, received: number, allowsChange: boolean): number {
  if (!allowsChange) return 0
  return money(Math.max(0, received - applied))
}

export function summarizePaymentDraft(
  lines: PaymentDraftLine[],
  methods: PaymentMethodRef[],
  pendingBalance: number,
): PaymentDraftTotals {
  const applied = sumMoney(
    lines.map((line) => lineAppliedAmount(line) ?? 0),
  )
  const cashApplied = sumMoney(
    lines.map((line) => {
      const method = methodById(methods, line.paymentMethodId)
      return method?.allowsChange ? (lineAppliedAmount(line) ?? 0) : 0
    }),
  )
  const cashReceived = sumMoney(
    lines.map((line) => {
      const method = methodById(methods, line.paymentMethodId)
      if (!method?.allowsChange) return 0
      return lineReceivedAmount(line, method) ?? 0
    }),
  )
  const remainingAfter = money(Math.max(0, pendingBalance - applied))
  return {
    applied,
    cashApplied,
    cashReceived,
    cashChange: lineChangeAmount(cashApplied, cashReceived, true),
    remainingAfter,
    coversBalance: remainingAfter <= 0 && applied > 0,
  }
}

export function validatePaymentDraft(
  lines: PaymentDraftLine[],
  methods: PaymentMethodRef[],
  pendingBalance: number,
): PaymentDraftIssue {
  const issues: PaymentDraftIssue = { lines: {} }
  if (lines.length === 0) {
    issues.form = 'Agrega al menos un método de pago.'
    return issues
  }

  let applied = 0
  lines.forEach((line, index) => {
    const method = methodById(methods, line.paymentMethodId)
    const prefix = line.key
    if (!method) {
      issues.lines[`${prefix}-method`] = 'Selecciona un método de pago activo.'
      return
    }
    if (!isTypingMoney(line.amountInput) || parseMoneyInput(line.amountInput) === null) {
      issues.lines[`${prefix}-amount`] = 'Ingresa un importe válido con hasta 2 decimales.'
      return
    }
    const amount = parseMoneyInput(line.amountInput) ?? 0
    if (amount <= 0) {
      issues.lines[`${prefix}-amount`] = 'El monto a aplicar debe ser mayor a 0.'
    }
    applied = money(applied + amount)

    if (method.allowsChange) {
      if (!isTypingMoney(line.receivedInput) || parseMoneyInput(line.receivedInput) === null) {
        issues.lines[`${prefix}-received`] = 'Ingresa el efectivo recibido.'
      } else {
        const received = parseMoneyInput(line.receivedInput) ?? 0
        if (received < amount) {
          issues.lines[`${prefix}-received`] = 'El efectivo recibido no cubre el monto aplicado.'
        }
      }
    } else if (method.requiresReference && !line.reference.trim()) {
      issues.lines[`${prefix}-reference`] = `Ingresa la referencia de ${method.name}.`
    }
    if (index === 0 && !method) {
      issues.form = 'Selecciona un método de pago.'
    }
  })

  if (applied - pendingBalance > 0.001) {
    issues.form = 'El pago supera el saldo pendiente de la cuenta.'
  }

  return issues
}

export function hasPaymentDraftIssues(issues: PaymentDraftIssue): boolean {
  return Boolean(issues.form) || Object.keys(issues.lines).length > 0
}

export function toPaymentPayload(
  lines: PaymentDraftLine[],
  methods: PaymentMethodRef[],
): PaymentLinePayload[] {
  return lines.map((line) => {
    const method = methodById(methods, line.paymentMethodId)
    const amount = lineAppliedAmount(line) ?? 0
    const payload: PaymentLinePayload = {
      paymentMethodId: line.paymentMethodId,
      amount,
    }
    if (method?.allowsChange) {
      payload.receivedAmount = lineReceivedAmount(line, method) ?? amount
    }
    if (!method?.allowsChange && line.reference.trim()) {
      payload.reference = line.reference.trim()
    }
    return payload
  })
}

export function cashQuickAmounts(currency: string, symbol: string): number[] {
  if (currency === 'PEN' || symbol.replace(/\s/g, '') === 'S/') {
    return [50, 100]
  }
  return []
}

const INFLIGHT_PREFIX = 'tables.pay.inflight.'

export interface InflightPayment {
  accountId: string
  idempotencyKey: string
  lines: PaymentLinePayload[]
}

export function saveInflightPayment(payload: InflightPayment): void {
  sessionStorage.setItem(`${INFLIGHT_PREFIX}${payload.accountId}`, JSON.stringify(payload))
}

export function readInflightPayment(accountId: string): InflightPayment | null {
  const raw = sessionStorage.getItem(`${INFLIGHT_PREFIX}${accountId}`)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as InflightPayment
    if (!parsed?.idempotencyKey || !Array.isArray(parsed.lines)) return null
    return parsed
  } catch {
    return null
  }
}

export function clearInflightPayment(accountId: string): void {
  sessionStorage.removeItem(`${INFLIGHT_PREFIX}${accountId}`)
}

/** Keep a draft only when the server may have registered the charge (timeout/5xx). */
export function shouldKeepInflightPayment(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const response = 'response' in error ? (error as { response?: { status?: number } }).response : undefined
  if (!response) return true
  return typeof response.status === 'number' && response.status >= 500
}

export function newIdempotencyKey(): string {
  return `pay-${crypto.randomUUID()}`
}
