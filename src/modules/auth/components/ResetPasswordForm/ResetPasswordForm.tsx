import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { CircleCheck, Lock } from 'lucide-react'
import { Button, Input } from '@/design-system'
import { ROUTES } from '@/constants/routes'
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '@/modules/auth/schemas/resetPassword.schema'
import { authService } from '@/modules/auth/services/auth.service'

/** Laravel's password reset emails link back with these as query params. */
export function ResetPasswordForm() {
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email')
  const token = searchParams.get('token')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
  })

  const resetPasswordMutation = useMutation({
    mutationFn: authService.resetPassword,
  })

  const onSubmit = handleSubmit((values) => {
    if (!email || !token || resetPasswordMutation.isPending) {
      return
    }

    resetPasswordMutation.mutate({
      email,
      token,
      password: values.password,
      password_confirmation: values.passwordConfirmation,
    })
  })

  if (resetPasswordMutation.isSuccess) {
    return (
      <>
        <p className="auth-form__success">
          <CircleCheck size={18} aria-hidden />
          <span>{resetPasswordMutation.data}</span>
        </p>
        <Link to={ROUTES.login} className="auth-form__link">
          Ir a iniciar sesión
        </Link>
      </>
    )
  }

  if (!email || !token) {
    return (
      <p className="auth-form__error" role="alert">
        El enlace de recuperación no es válido o ha expirado. Solicita uno nuevo desde{' '}
        <Link to={ROUTES.forgotPassword} className="auth-form__link">
          recuperar contraseña
        </Link>
        .
      </p>
    )
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <Input
        label="Nueva Contraseña"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        leadingIcon={<Lock size={16} />}
        error={errors.password?.message}
        disabled={resetPasswordMutation.isPending}
        {...register('password')}
      />
      <Input
        label="Confirmar Contraseña"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        leadingIcon={<Lock size={16} />}
        error={errors.passwordConfirmation?.message}
        disabled={resetPasswordMutation.isPending}
        {...register('passwordConfirmation')}
      />

      {resetPasswordMutation.isError ? (
        <p className="auth-form__error" role="alert">
          No fue posible actualizar tu contraseña. El enlace pudo haber expirado.
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        loading={resetPasswordMutation.isPending}
        disabled={resetPasswordMutation.isPending}
      >
        Restablecer Contraseña
      </Button>
    </form>
  )
}
