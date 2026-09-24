import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import type { ApiResponse } from '@/types/api.types'
import type { CashClosingSummary, CashSession } from '@/modules/cash-register/types/cash-register.types'

interface CashSessionDto {
  id: string
  status: 'OPEN' | 'CLOSING' | 'CLOSED'
  opening_amount: number
  expected_amount: number | null
  counted_amount: number | null
  discrepancy: number | null
  payment_summary: Record<string, number>
  counted_breakdown: Record<string, number>
  opened_at: string
  closed_at: string | null
}

function mapSession(dto: CashSessionDto): CashSession {
  return {
    id: String(dto.id), status: dto.status, openingAmount: Number(dto.opening_amount),
    expectedAmount: dto.expected_amount === null ? null : Number(dto.expected_amount),
    countedAmount: dto.counted_amount === null ? null : Number(dto.counted_amount),
    discrepancy: dto.discrepancy === null ? null : Number(dto.discrepancy),
    paymentSummary: dto.payment_summary ?? {}, countedBreakdown: dto.counted_breakdown ?? {},
    openedAt: dto.opened_at, closedAt: dto.closed_at,
  }
}

async function data<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  return (await request).data.data
}

const base = API_ENDPOINTS.cashRegister

export const cashRegisterService = {
  current: async (): Promise<CashSession | null> => {
    const response = await data<CashSessionDto | null>(httpClient.get(`${base}/current`))
    return response ? mapSession(response) : null
  },
  open: async (openingAmount: number): Promise<CashSession> =>
    mapSession(await data<CashSessionDto>(httpClient.post(`${base}/open`, { opening_amount: openingAmount }))),
  closingSummary: async (): Promise<CashClosingSummary> => {
    const response = await data<{ session: CashSessionDto; payment_summary: Record<string, number>; sales_total: number; expected_amount: number }>(httpClient.get(`${base}/closing-summary`))
    return { session: mapSession(response.session), paymentSummary: response.payment_summary ?? {}, salesTotal: Number(response.sales_total), expectedAmount: Number(response.expected_amount) }
  },
  close: async (countedBreakdown: Record<string, number>): Promise<CashSession> =>
    mapSession(await data<CashSessionDto>(httpClient.post(`${base}/close`, { counted_breakdown: countedBreakdown }))),
}
