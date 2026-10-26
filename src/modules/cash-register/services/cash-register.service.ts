import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import type { ApiResponse } from '@/types/api.types'
import type {
  CashClosingSummary,
  CashSession,
  CashSessionDto,
  CashSessionWithSales,
  CashSessionWithSalesDto,
  CashSessionWithUsername,
  CashSessionWithUsernameDto,
  ClosedCashSessionsRequest,
  PaginationInfo,
  PaginationInfoDto
} from '@/modules/cash-register/types/cash-register.types'
import { mapCashSession, mapCashSessionWithSales, mapCashSessionWithUser, mapPaginationInfo } from '@/modules/cash-register/utils/cash-register.mapper'

async function data<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  return (await request).data.data
}

const base = API_ENDPOINTS.cashRegister

export const cashRegisterService = {
  current: async (): Promise<CashSession | null> => {
    const response = await data<CashSessionDto | null>(httpClient.get(`${base}/current`))
    return response ? mapCashSession(response) : null
  },
  open: async (openingAmount: number): Promise<CashSession> =>
    mapCashSession(await data<CashSessionDto>(httpClient.post(`${base}/open`, { opening_amount: openingAmount }))),
  closingSummary: async (): Promise<CashClosingSummary> => {
    const response = await data<{ session: CashSessionDto; payment_summary: Record<string, number>; sales_total: number; expected_amount: number }>(httpClient.get(`${base}/closing-summary`))
    return { session: mapCashSession(response.session), paymentSummary: response.payment_summary ?? {}, salesTotal: Number(response.sales_total), expectedAmount: Number(response.expected_amount) }
  },
  close: async (countedBreakdown: Record<string, number>): Promise<CashSession> =>
    mapCashSession(await data<CashSessionDto>(httpClient.post(`${base}/close`, { counted_breakdown: countedBreakdown }))),

  closedSessions: async (request: ClosedCashSessionsRequest): Promise<{
    data: CashSessionWithUsername[]
    meta: PaginationInfo
  }> => {
    const response = await data<{data: CashSessionWithUsernameDto[], meta: PaginationInfoDto}>(
      httpClient.get(`${base}/sessions`, {
        params: request,
      })
    )
    return { data: response.data.map(mapCashSessionWithUser), meta: mapPaginationInfo(response.meta) }
  },

  one: async (id: string | number): Promise<CashSessionWithSales> => {
    const response = await data<CashSessionWithSalesDto>(httpClient.get(`${base}/sessions/${id}`))
    return mapCashSessionWithSales(response)
  }
}
