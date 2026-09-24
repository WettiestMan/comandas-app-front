import { Navigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'

/** Acceso antiguo: Coordinación ahora vive en Pase y entrega. */
export function KitchenCoordinationPage() {
  return <Navigate to={ROUTES.kitchenPass} replace />
}
