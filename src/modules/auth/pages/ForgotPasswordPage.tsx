import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthTemplate } from '@/design-system'
import { ROUTES } from '@/constants/routes'
import { appConfig } from '@/config/app.config'
import { ForgotPasswordForm } from '@/modules/auth/components/ForgotPasswordForm'

export function ForgotPasswordPage() {
  return (
    <AuthTemplate>
      <Link to={ROUTES.login} className="ds-auth-template__back-link">
        <ArrowLeft size={16} aria-hidden />
        Volver al inicio de sesión
      </Link>

      <h1 className="ds-auth-template__title">Recuperar Contraseña</h1>
      <p className="ds-auth-template__subtitle">
        Introduce el correo electrónico asociado a tu cuenta de {appConfig.appName}. Te enviaremos un
        enlace seguro para restablecer tu contraseña.
      </p>

      <ForgotPasswordForm />
    </AuthTemplate>
  )
}
