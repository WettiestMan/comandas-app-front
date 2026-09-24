import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Button, Checkbox, Input } from '@/design-system'
import { ROUTES } from '@/constants/routes'
import { loginSchema, type LoginFormValues } from '@/modules/auth/schemas/login.schema'
import { authService } from '@/modules/auth/services/auth.service'
import { useAuthStore } from '@/store/auth.store'
import { getDefaultRouteByRole } from '@/utils/getDefaultRouteByRole'

interface LocationState {
  from?: { pathname: string }
}

/** Friendly, non-technical message for any login failure (401/422/network). */
const CREDENTIALS_ERROR_MESSAGE = 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.'

export function LoginForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const setSession = useAuthStore((state) => state.setSession)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  })

  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: ({ session, token }) => {
      setSession(session, token)
      const state = location.state as LocationState | null
      const target = state?.from?.pathname ?? getDefaultRouteByRole(session.roles, session.defaultRoute)
      void navigate(target, { replace: true })
    },
  })

  const onSubmit = handleSubmit((values) => {
    if (loginMutation.isPending) {
      return
    }
    loginMutation.mutate(values)
  })

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <Input
        label="Correo Electrónico"
        type="email"
        autoComplete="email"
        placeholder="administrador@resto.com"
        leadingIcon={<Mail size={16} />}
        error={errors.email?.message}
        disabled={loginMutation.isPending}
        {...register('email')}
      />
      <Input
        label="Contraseña"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        placeholder="••••••••"
        leadingIcon={<Lock size={16} />}
        trailingAction={
          <button
            type="button"
            className="auth-form__toggle-password"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        }
        error={errors.password?.message}
        disabled={loginMutation.isPending}
        {...register('password')}
      />

      <div className="auth-form__row">
        <Checkbox label="Recordarme" {...register('remember')} />
        <Link to={ROUTES.forgotPassword} className="auth-form__link">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      {loginMutation.isError ? (
        <p className="auth-form__error" role="alert">
          {CREDENTIALS_ERROR_MESSAGE}
        </p>
      ) : null}

      <Button type="submit" size="lg" loading={loginMutation.isPending} disabled={loginMutation.isPending}>
        Iniciar Sesión
      </Button>
    </form>
  )
}
