import { describe, expect, it } from 'vitest'
import type { PaymentMethodRef } from '@/modules/tables/types'
import {
  cashQuickAmounts,
  createPaymentLine,
  parseMoneyInput,
  shouldKeepInflightPayment,
  summarizePaymentDraft,
  toPaymentPayload,
  validatePaymentDraft,
} from '@/modules/tables/utils/paymentDraft'

const cash: PaymentMethodRef = {
  id: 'cash',
  code: 'CASH',
  name: 'Efectivo',
  description: 'Caja',
  requiresReference: false,
  allowsChange: true,
}

const card: PaymentMethodRef = {
  id: 'card',
  code: 'CARD',
  name: 'Tarjeta',
  description: 'POS',
  requiresReference: true,
  allowsChange: false,
}

describe('paymentDraft', () => {
  it('parses comma decimals and rejects invalid precision', () => {
    expect(parseMoneyInput('36,50')).toBe(36.5)
    expect(parseMoneyInput('20')).toBe(20)
    expect(parseMoneyInput('10.123')).toBeNull()
    expect(parseMoneyInput('')).toBeNull()
    expect(parseMoneyInput('-5')).toBeNull()
  })

  it('computes exact cash with change from received, not from applied', () => {
    const line = createPaymentLine(cash.id, 36)
    line.receivedInput = '50'
    const totals = summarizePaymentDraft([line], [cash], 36)
    expect(totals.applied).toBe(36)
    expect(totals.cashReceived).toBe(50)
    expect(totals.cashChange).toBe(14)
    expect(totals.remainingAfter).toBe(0)
    expect(totals.coversBalance).toBe(true)
  })

  it('computes mixed cash + card to zero remaining', () => {
    const cashLine = createPaymentLine(cash.id, 20)
    cashLine.receivedInput = '20'
    const cardLine = createPaymentLine(card.id, 16)
    cardLine.reference = '004521'
    const totals = summarizePaymentDraft([cashLine, cardLine], [cash, card], 36)
    expect(totals.applied).toBe(36)
    expect(totals.remainingAfter).toBe(0)
    expect(totals.cashChange).toBe(0)
  })

  it('keeps a remaining balance for a partial payment', () => {
    const line = createPaymentLine(cash.id, 20)
    const totals = summarizePaymentDraft([line], [cash], 36)
    expect(totals.remainingAfter).toBe(16)
    expect(totals.coversBalance).toBe(false)
  })

  it('rejects an amount over the pending balance', () => {
    const line = createPaymentLine(cash.id, 40)
    const issues = validatePaymentDraft([line], [cash], 36)
    expect(issues.form).toMatch(/supera el saldo/)
  })

  it('rejects cash received below the applied amount', () => {
    const line = createPaymentLine(cash.id, 20)
    line.receivedInput = '10'
    const issues = validatePaymentDraft([line], [cash], 36)
    expect(issues.lines[`${line.key}-received`]).toMatch(/no cubre/)
  })

  it('requires a reference when the method asks for it', () => {
    const line = createPaymentLine(card.id, 16)
    const issues = validatePaymentDraft([line], [card], 36)
    expect(issues.lines[`${line.key}-reference`]).toMatch(/referencia/)
  })

  it('does not send received amount for non-cash methods', () => {
    const line = createPaymentLine(card.id, 16)
    line.receivedInput = '40'
    line.reference = 'AUTH-1'
    const [payload] = toPaymentPayload([line], [card])
    expect(payload?.receivedAmount).toBeUndefined()
    expect(payload?.amount).toBe(16)
    expect(payload?.reference).toBe('AUTH-1')
  })

  it('offers PEN cash shortcuts and skips other currencies', () => {
    expect(cashQuickAmounts('PEN', 'S/')).toEqual([50, 100])
    expect(cashQuickAmounts('USD', '$')).toEqual([])
  })

  it('keeps an inflight charge only when the server may have accepted it', () => {
    expect(shouldKeepInflightPayment({ message: 'Debe abrir caja para poder registrar ventas.', response: { status: 409 } })).toBe(false)
    expect(shouldKeepInflightPayment({ response: { status: 422 } })).toBe(false)
    expect(shouldKeepInflightPayment({ response: { status: 500 } })).toBe(true)
    expect(shouldKeepInflightPayment({ message: 'Network Error' })).toBe(true)
  })
})
