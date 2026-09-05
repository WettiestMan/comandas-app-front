import { Badge } from '@/design-system/atoms/Badge'
import type { StatusVariant } from '@/types/common.types'

export interface StatusBadgeProps {
  status: string
  variant?: StatusVariant
  className?: string
}

export function StatusBadge({
  status,
  variant = 'default',
  className = '',
}: StatusBadgeProps) {
  return (
    <Badge variant={variant} className={className}>
      {status}
    </Badge>
  )
}
