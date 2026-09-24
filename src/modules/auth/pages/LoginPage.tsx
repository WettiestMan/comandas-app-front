import { AuthTemplate } from '@/design-system'
import { AuthBranding } from '@/modules/auth/components/AuthBranding'
import { LoginForm } from '@/modules/auth/components/LoginForm'

export function LoginPage() {
  return (
    <AuthTemplate>
      <AuthBranding />
      <LoginForm />
    </AuthTemplate>
  )
}
