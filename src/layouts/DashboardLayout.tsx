import { Outlet } from 'react-router-dom'
import { DashboardTemplate } from '@/design-system/templates/DashboardTemplate'

export function DashboardLayout() {
  return (
    <DashboardTemplate>
      <Outlet />
    </DashboardTemplate>
  )
}
