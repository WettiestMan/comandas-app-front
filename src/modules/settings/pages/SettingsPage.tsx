import { Navigate, Outlet } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  CircleCheck,
  Clock,
  CookingPot,
  CreditCard,
  Flame,
  ListOrdered,
  Package,
  Table2,
} from 'lucide-react'
import { Tabs } from '@/design-system'
import { ROUTES } from '@/constants/routes'
import '@/styles/settings.css'

const SETTINGS_TABS = [
  { key: 'general', label: 'Checklist & General', to: ROUTES.settingsGeneral, icon: CircleCheck },
  { key: 'restaurant', label: 'Restaurante & Sedes', to: ROUTES.settingsRestaurant, icon: Building2 },
  { key: 'spaces', label: 'Ambientes & Mesas (Mapa)', to: ROUTES.settingsSpaces, icon: Table2 },
  { key: 'kitchen', label: 'Áreas Cocina & Tiempos', to: ROUTES.settingsKitchen, icon: Flame },
  { key: 'dishes', label: 'Platos & Recetas', to: ROUTES.settingsDishes, icon: CookingPot },
  { key: 'supplies', label: 'Insumos & Almacenes', to: ROUTES.settingsSupplies, icon: Package },
  { key: 'payments', label: 'Pagos & Impuestos', to: ROUTES.settingsPayments, icon: CreditCard },
  { key: 'reasons', label: 'Motivos Cancel. / Merma', to: ROUTES.settingsReasons, icon: AlertTriangle },
  { key: 'schedule', label: 'Horario', to: ROUTES.settingsSchedule, icon: Clock },
  { key: 'statuses', label: 'Estados de Pedido', to: ROUTES.settingsOrderStatuses, icon: ListOrdered },
]

export function SettingsPage() {
  return (
    <section className="page-shell settings-page">
      <div className="settings-page__top">
        <h2 className="settings-page__kicker">Configuración y Maestros del Sistema</h2>
        <span className="settings-online">
          <span className="settings-online__dot" aria-hidden />
          Sistema Online
        </span>
      </div>
      <Tabs items={SETTINGS_TABS} end />
      <Outlet />
    </section>
  )
}

export function SettingsIndexRedirect() {
  return <Navigate to={ROUTES.settingsRestaurant} replace />
}
