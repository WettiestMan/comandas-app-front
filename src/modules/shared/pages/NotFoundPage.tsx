import { useNavigate } from 'react-router-dom'
import { Button } from '@/design-system'
import { ROUTES } from '@/constants/routes'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <section className="status-page">
      <p className="status-page__code">404</p>
      <h1>La página solicitada no existe</h1>
      <Button type="button" onClick={() => void navigate(ROUTES.dashboard)}>
        Volver al dashboard
      </Button>
    </section>
  )
}
