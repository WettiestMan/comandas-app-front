import { Navigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'

export function UsersPage() {
  return <Navigate to={ROUTES.settingsUsers} replace />
}
