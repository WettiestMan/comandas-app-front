import { Outlet, useLocation } from 'react-router-dom'
import { DashboardTemplate } from '@/design-system/templates/DashboardTemplate'
import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/constants/permissions'
import { usePermissions } from '@/hooks/usePermissions'
import { useKitchenRealtime } from '@/modules/kitchen/hooks/useKitchenRealtime'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'

export function DashboardLayout() {
  const location = useLocation()
  const { hasAnyPermission } = usePermissions()
  const fullscreen = useKitchenUiStore((state) => state.fullscreen)
  const isKitchen = location.pathname.startsWith(ROUTES.kitchen)
  const className = [
    isKitchen ? 'ds-dashboard-template--kitchen' : '',
    isKitchen && fullscreen ? 'ds-dashboard-template--kitchen-full' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const canListen = hasAnyPermission([PERMISSIONS.KDS_VER, PERMISSIONS.MESAS_VER])
  const { stale } = useKitchenRealtime(canListen)

  return (
    <DashboardTemplate className={className || undefined}>
      {stale ? (
        <p className="tables-feedback tables-feedback--error" role="status">
          Conexión con cocina interrumpida. Los datos pueden estar desactualizados.
        </p>
      ) : null}
      <Outlet />
    </DashboardTemplate>
  )
}
