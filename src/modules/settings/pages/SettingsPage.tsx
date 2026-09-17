import { Navigate, Outlet } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  CookingPot,
  CreditCard,
  Flame,
  KeyRound,
  ListOrdered,
  Package,
  Shield,
  Table2,
  Users,
} from 'lucide-react'
import { Tabs } from '@/design-system'
import { ROUTES } from '@/constants/routes'
import '@/styles/settings.css'

const SETTINGS_TABS = [
  { key: 'restaurant', label: 'Restaurante & Sedes', to: ROUTES.settingsRestaurant, icon: Building2 },
  { key: 'tables', label: 'Mesas & Zonas', to: ROUTES.settingsTables, icon: Table2 },
  { key: 'kitchen', label: 'Áreas Cocina & Tiempos', to: ROUTES.settingsKitchen, icon: Flame },
  { key: 'dishes', label: 'Platos & Recetas', to: ROUTES.settingsDishes, icon: CookingPot },
  { key: 'supplies', label: 'Insumos & Almacenes', to: ROUTES.settingsSupplies, icon: Package },
  { key: 'payments', label: 'Pagos & Impuestos', to: ROUTES.settingsPayments, icon: CreditCard },
  { key: 'reasons', label: 'Motivos Cancel. / Merma', to: ROUTES.settingsReasons, icon: AlertTriangle },
  { key: 'statuses', label: 'Estados de Pedido', to: ROUTES.settingsOrderStatuses, icon: ListOrdered },
  { key: 'users', label: 'Usuarios', to: ROUTES.settingsUsers, icon: Users },
  { key: 'roles', label: 'Roles', to: ROUTES.settingsRoles, icon: Shield },
  //{ key: 'permissions', label: 'Permisos', to: ROUTES.settingsPermissions, icon: KeyRound },
]

export function SettingsPage() {
  return (
    <section className="page-shell settings-page">
      <Tabs items={SETTINGS_TABS} end />
      <Outlet />
    </section>
  )
}

export function SettingsIndexRedirect() {
  return <Navigate to={ROUTES.settingsRestaurant} replace />
}
