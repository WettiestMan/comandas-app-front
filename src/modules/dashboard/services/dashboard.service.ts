import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { env } from '@/config/env'
import type { ApiResponse } from '@/types/api.types'
import type { DashboardOverview } from '@/modules/dashboard/types/dashboard.types'

/**
 * Raw Laravel payload — see docs/backend-auth-contract.md for the full contract.
 * GET /api/dashboard ->
 * { "success": true, "data": { "summary": {...}, "recent_activity": [...], "alerts": [...] } }
 */
interface DashboardSummaryDto {
  sales_today: number
  open_tables: number
  active_orders: number
  pending_kitchen: number
  critical_stock: number
}

interface DashboardActivityDto {
  id: string
  description: string
  occurred_at: string
}

interface DashboardAlertDto {
  id: string
  message: string
  severity: 'info' | 'warning' | 'danger'
}

interface DashboardOverviewDto {
  summary: DashboardSummaryDto
  recent_activity: DashboardActivityDto[]
  alerts: DashboardAlertDto[]
}

const MOCK_DASHBOARD_OVERVIEW: DashboardOverview = {
  summary: {
    salesToday: 0,
    openTables: 0,
    activeOrders: 0,
    pendingKitchen: 0,
    criticalStock: 0,
  },
  recentActivity: [],
  alerts: [],
}

function mapOverview(dto: DashboardOverviewDto): DashboardOverview {
  return {
    summary: {
      salesToday: dto.summary.sales_today,
      openTables: dto.summary.open_tables,
      activeOrders: dto.summary.active_orders,
      pendingKitchen: dto.summary.pending_kitchen,
      criticalStock: dto.summary.critical_stock,
    },
    recentActivity: dto.recent_activity.map((item) => ({
      id: item.id,
      description: item.description,
      occurredAt: item.occurred_at,
    })),
    alerts: dto.alerts,
  }
}

/**
 * Laravel doesn't exist yet, so this resolves to a safe, all-zero mock by
 * default (see `env.useMocks`). Once the backend is ready, set
 * `VITE_USE_MOCKS=false` — no other file needs to change.
 */
export async function getDashboardOverview(): Promise<DashboardOverview> {
  if (env.useMocks) {
    return MOCK_DASHBOARD_OVERVIEW
  }

  const { data } = await httpClient.get<ApiResponse<DashboardOverviewDto>>(API_ENDPOINTS.dashboard)
  return mapOverview(data.data)
}
