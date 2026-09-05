import { useNavigate } from 'react-router-dom'
import { Button } from '@/design-system'
import { ROUTES } from '@/constants/routes'

export function ForbiddenPage() {
  const navigate = useNavigate()

  return (
    <section className="status-page">
      <p className="status-page__code">403</p>
      <h1>No tienes permisos para ver esta página</h1>
      <p>Si crees que esto es un error, contacta a un administrador.</p>
      <Button type="button" onClick={() => void navigate(ROUTES.dashboard)}>
        Volver al dashboard
      </Button>
    </section>
  )
}
