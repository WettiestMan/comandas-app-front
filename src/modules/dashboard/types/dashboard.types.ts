export interface DashboardSummary {
  salesToday: number
  openTables: number
  activeOrders: number
  pendingKitchen: number
  criticalStock: number
}

export interface DashboardActivityItem {
  id: string
  description: string
  occurredAt: string
}

export interface DashboardAlert {
  id: string
  message: string
  severity: 'info' | 'warning' | 'danger'
}

export interface DashboardOverview {
  summary: DashboardSummary
  recentActivity: DashboardActivityItem[]
  alerts: DashboardAlert[]
}
