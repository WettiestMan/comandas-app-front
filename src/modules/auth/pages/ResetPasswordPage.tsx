import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthTemplate } from '@/design-system'
import { ROUTES } from '@/constants/routes'
import { ResetPasswordForm } from '@/modules/auth/components/ResetPasswordForm'

export function ResetPasswordPage() {
  return (
    <AuthTemplate>
      <Link to={ROUTES.login} className="ds-auth-template__back-link">
        <ArrowLeft size={16} aria-hidden />
        Volver al inicio de sesión
      </Link>

      <h1 className="ds-auth-template__title">Restablecer Contraseña</h1>
      <p className="ds-auth-template__subtitle">Ingresa y confirma tu nueva contraseña.</p>

      <ResetPasswordForm />
    </AuthTemplate>
  )
}
