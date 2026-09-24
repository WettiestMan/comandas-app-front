import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Spinner } from '@/design-system/atoms/Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  children: ReactNode
}

const variantClassName: Record<ButtonVariant, string> = {
  primary: 'ds-button--primary',
  secondary: 'ds-button--secondary',
  ghost: 'ds-button--ghost',
  danger: 'ds-button--danger',
}

const sizeClassName: Record<ButtonSize, string> = {
  sm: 'ds-button--sm',
  md: 'ds-button--md',
  lg: 'ds-button--lg',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      className={`ds-button ${variantClassName[variant]} ${sizeClassName[size]} ${className}`.trim()}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size="sm" label="Cargando" /> : null}
      <span>{children}</span>
    </button>
  )
}
