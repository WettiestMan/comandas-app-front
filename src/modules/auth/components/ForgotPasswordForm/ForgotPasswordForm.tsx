import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { CircleCheck, Info, Mail } from 'lucide-react'
import { Button, Input } from '@/design-system'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '@/modules/auth/schemas/forgotPassword.schema'
import { authService } from '@/modules/auth/services/auth.service'

export function ForgotPasswordForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const forgotPasswordMutation = useMutation({
    mutationFn: authService.forgotPassword,
  })

  const onSubmit = handleSubmit((values) => {
    if (forgotPasswordMutation.isPending) {
      return
    }
    forgotPasswordMutation.mutate(values)
  })

  // Security: never reveal whether the email exists. Success and "already
  // sent" states look identical to the user regardless of backend response.
  if (forgotPasswordMutation.isSuccess) {
    return (
      <p className="auth-form__success">
        <CircleCheck size={18} aria-hidden />
        <span>{forgotPasswordMutation.data}</span>
      </p>
    )
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <Input
        label="Correo Electrónico de Recuperación"
        type="email"
        autoComplete="email"
        placeholder="ejemplo@restomanager.com"
        leadingIcon={<Mail size={16} />}
        error={errors.email?.message}
        disabled={forgotPasswordMutation.isPending}
        {...register('email')}
      />

      <p className="auth-form__notice">
        <Info size={16} aria-hidden />
        <span>Verifique su bandeja de SPAM si no recibe el correo en 5 minutos.</span>
      </p>

      <Button
        type="submit"
        size="lg"
        loading={forgotPasswordMutation.isPending}
        disabled={forgotPasswordMutation.isPending}
      >
        Enviar enlace de recuperación
      </Button>
    </form>
  )
}
