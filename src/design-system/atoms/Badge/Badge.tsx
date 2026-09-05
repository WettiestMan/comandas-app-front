import type { HTMLAttributes, ReactNode } from 'react'
import type { StatusVariant } from '@/types/common.types'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: StatusVariant
  children: ReactNode
}

export function Badge({
  variant = 'default',
  children,
  className = '',
  ...props
}: BadgeProps) {
  return (
    <span className={`ds-badge ds-badge--${variant} ${className}`.trim()} {...props}>
      {children}
    </span>
  )
}
