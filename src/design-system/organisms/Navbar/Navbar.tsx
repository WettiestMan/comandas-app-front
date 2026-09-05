import { Bell, Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { Button } from '@/design-system/atoms/Button'
import { SearchInput } from '@/design-system/molecules/SearchInput'
import { UserMenu } from '@/design-system/molecules/UserMenu'
import { appConfig } from '@/config/app.config'
import { findNavigationItemByPath } from '@/config/navigation'
import { ROLE_LABELS } from '@/constants/roles'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { useLogout } from '@/modules/auth/hooks/useLogout'
import { useAppStore } from '@/store/app.store'
import { useNotificationStore } from '@/store/notification.store'

export function Navbar() {
  const toggleSidebar = useAppStore((state) => state.toggleSidebar)
  const { user, roles, isAuthenticated } = useAuth()
  const { logout, isLoggingOut } = useLogout()
  const notificationCount = useNotificationStore((state) => state.notifications.length)
  const location = useLocation()

  const activeItem = findNavigationItemByPath(location.pathname)
  const firstName = user?.name.split(' ')[0]
  const isDashboard = location.pathname === ROUTES.dashboard

  const title = isDashboard && firstName ? `¡Hola, ${firstName}!` : activeItem?.label ?? appConfig.appName
  const subtitle = isDashboard
    ? `Bienvenido al menú principal de ${appConfig.appName}. Elige un módulo para comenzar.`
    : activeItem?.description

  const roleLabel = roles[0] ? roles[0].name || ROLE_LABELS[roles[0].code] : undefined

  return (
    <header className="ds-navbar">
      <div className="ds-navbar__left">
        <Button
          variant="ghost"
          size="sm"
          className="ds-navbar__menu-toggle"
          aria-label="Alternar menú lateral"
          onClick={toggleSidebar}
        >
          <Menu size={20} />
        </Button>
        <div className="ds-navbar__heading">
          <h1 className="ds-navbar__title">{title}</h1>
          {subtitle ? <p className="ds-navbar__subtitle">{subtitle}</p> : null}
        </div>
      </div>
      <div className="ds-navbar__right">
        <SearchInput
          label=""
          aria-label="Buscar pedido, mesa"
          placeholder="Buscar pedido, mesa..."
          className="ds-navbar__search"
        />
        <button type="button" className="ds-navbar__icon-button" aria-label="Notificaciones">
          <Bell size={18} aria-hidden />
          {notificationCount > 0 ? <span className="ds-navbar__badge-dot" aria-hidden /> : null}
        </button>
        {isAuthenticated && user ? (
          <UserMenu
            name={user.name}
            roleLabel={roleLabel}
            onLogout={logout}
            isLoggingOut={isLoggingOut}
          />
        ) : null}
      </div>
    </header>
  )
}
