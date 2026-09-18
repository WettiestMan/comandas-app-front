import { Outlet, useLocation } from 'react-router-dom'
import { DashboardTemplate } from '@/design-system/templates/DashboardTemplate'
import { ROUTES } from '@/constants/routes'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'

export function DashboardLayout() {
  const location = useLocation()
  const fullscreen = useKitchenUiStore((state) => state.fullscreen)
  const isKitchen = location.pathname.startsWith(ROUTES.kitchen)
  const className = [
    isKitchen ? 'ds-dashboard-template--kitchen' : '',
    isKitchen && fullscreen ? 'ds-dashboard-template--kitchen-full' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <DashboardTemplate className={className || undefined}>
      <Outlet />
    </DashboardTemplate>
  )
}
