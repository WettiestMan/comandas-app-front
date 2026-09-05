import type { ReactNode } from 'react'
import { Navbar } from '@/design-system/organisms/Navbar'
import { Sidebar } from '@/design-system/organisms/Sidebar'

export interface DashboardTemplateProps {
  children: ReactNode
}

export function DashboardTemplate({ children }: DashboardTemplateProps) {
  return (
    <div className="ds-dashboard-template">
      <Sidebar />
      <div className="ds-dashboard-template__content">
        <Navbar />
        <main className="ds-dashboard-template__main">{children}</main>
      </div>
    </div>
  )
}
