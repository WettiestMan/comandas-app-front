import { Coffee } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { filterNavigationForUser, navigationConfig } from '@/config/navigation'
import { appConfig } from '@/config/app.config'
import { useAuth } from '@/hooks/useAuth'
import { usePermissions } from '@/hooks/usePermissions'
import { useAppStore } from '@/store/app.store'
import { ROLES } from '@/constants/roles'

export function Sidebar() {
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen)
  const { permissions } = usePermissions()
  const { roles } = useAuth()
  const items = filterNavigationForUser(
    navigationConfig,
    permissions,
    roles.map((role) => role.code),
  )

  return (
    <>
      {sidebarOpen ? (
        <button
          type="button"
          className="ds-sidebar__overlay"
          aria-label="Cerrar menú"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}
      <aside className={`ds-sidebar${sidebarOpen ? ' ds-sidebar--open' : ''}`}>
        <div className="ds-sidebar__brand">
          <span className="ds-sidebar__brand-icon">
            <Coffee size={20} aria-hidden />
          </span>
          <span className="ds-sidebar__brand-text">
            <span className="ds-sidebar__brand-name">{appConfig.appName}</span>
            {
              roles.find((x) => x.code === ROLES['ADMIN']) &&
              (
                <span className="ds-sidebar__brand-tagline">{appConfig.tagline}</span>
              )
            }
          </span>
        </div>

        <nav className="ds-sidebar__nav" aria-label="Navegación principal">
          {items.map(({ key, path, label, icon: Icon }) => (
            <NavLink
              key={key}
              to={path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `ds-sidebar__link${isActive ? ' ds-sidebar__link--active' : ''}`
              }
            >
              <Icon size={18} aria-hidden />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ds-sidebar__status">
          <span className="ds-sidebar__status-dot" aria-hidden />
          <span>Turno de Almuerzo Activo</span>
        </div>
      </aside>
    </>
  )
}
