import type { HTMLAttributes } from 'react'

export type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name: string
  size?: AvatarSize
}

const sizeClassName: Record<AvatarSize, string> = {
  sm: 'ds-avatar--sm',
  md: 'ds-avatar--md',
  lg: 'ds-avatar--lg',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) {
    return '?'
  }

  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''

  return `${first}${last}`.toUpperCase()
}

export function Avatar({ name, size = 'md', className = '', ...props }: AvatarProps) {
  return (
    <span
      className={`ds-avatar ${sizeClassName[size]} ${className}`.trim()}
      role="img"
      aria-label={name}
      {...props}
    >
      {getInitials(name)}
    </span>
  )
}
