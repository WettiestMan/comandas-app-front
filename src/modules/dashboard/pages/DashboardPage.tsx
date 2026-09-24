import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Spinner } from '@/design-system'
import { filterNavigationForUser, navigationConfig } from '@/config/navigation'
import { PERMISSIONS } from '@/constants/permissions'
import { queryKeys } from '@/constants/queryKeys'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { usePermissions } from '@/hooks/usePermissions'
import { getDashboardOverview } from '@/modules/dashboard/services/dashboard.service'
import { formatCurrency } from '@/utils/formatCurrency'

export function DashboardPage() {
  const navigate = useNavigate()
  const { permissions } = usePermissions()
  const { roles } = useAuth()
  const modules = filterNavigationForUser(
    navigationConfig,
    permissions,
    roles.map((role) => role.code),
  )

  const { data, isLoading, isError } = useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: getDashboardOverview,
  })

  const kpis = data
    ? [
        { label: 'Ventas de Hoy', value: formatCurrency(data.summary.salesToday) },
        { label: 'Mesas Abiertas', value: String(data.summary.openTables) },
        { label: 'Comandas Activas', value: String(data.summary.activeOrders) },
        { label: 'Pendientes en Cocina', value: String(data.summary.pendingKitchen) },
        { label: 'Stock Crítico', value: String(data.summary.criticalStock) },
      ]
    : []

  return (
    <section className="page-shell">
      {isLoading ? (
        <div className="dashboard-kpis">
          <Spinner size="md" label="Cargando resumen" />
        </div>
      ) : null}

      {isError ? (
        <p className="page-shell__note">
          No se pudo cargar el resumen del día. Los accesos rápidos siguen disponibles abajo.
        </p>
      ) : null}

      {data ? (
        <div className="dashboard-kpis">
          {kpis.map((kpi) => (
            <div className="dashboard-kpi" key={kpi.label}>
              <span className="dashboard-kpi__label">{kpi.label}</span>
              <span className="dashboard-kpi__value">{kpi.value}</span>
            </div>
          ))}
        </div>
      ) : null}

      {permissions.includes(PERMISSIONS.REPORTES_VER) ? (
        <p className="page-shell__note">
          <Button variant="ghost" onClick={() => void navigate(ROUTES.reports)}>
            Ver resumen gerencial
          </Button>
        </p>
      ) : null}

      <div className="dashboard-section-header">
        <h2 className="dashboard-section-header__title">Accesos Rápidos del Sistema</h2>
        <span className="dashboard-section-header__meta">{modules.length} Módulos Disponibles</span>
      </div>

      <div className="dashboard-grid">
        {modules.map(({ key, label, description, path, icon: Icon, accent }) => (
          <button
            key={key}
            type="button"
            className={`dashboard-card dashboard-card--${accent}`}
            onClick={() => void navigate(path)}
          >
            <div className="dashboard-card__top">
              <span className="dashboard-card__icon">
                <Icon size={20} aria-hidden />
              </span>
              <ArrowRight size={16} className="dashboard-card__arrow" aria-hidden />
            </div>
            <span className="dashboard-card__title">{label}</span>
            <span className="dashboard-card__description">{description}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
