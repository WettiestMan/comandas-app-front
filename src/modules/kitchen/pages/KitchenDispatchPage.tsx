import { Navigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'

/** Acceso antiguo: Despacho ahora vive en Pase y entrega. */
export function KitchenDispatchPage() {
  return <Navigate to={ROUTES.kitchenPass} replace />
}
