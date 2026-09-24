import type { ReactNode } from 'react'
import type { IconComponent } from '@/types/common.types'

export interface EmptyStateProps {
  title: string
  description?: string
  icon?: IconComponent
  action?: ReactNode
}

/** Consistent "no data yet" placeholder for lists/tables. */
export function EmptyState({ title, description, icon: Icon, action }: EmptyStateProps) {
  return (
    <div className="ds-empty-state">
      {Icon ? (
        <span className="ds-empty-state__icon">
          <Icon size={22} aria-hidden />
        </span>
      ) : null}
      <p className="ds-empty-state__title">{title}</p>
      {description ? <p className="ds-empty-state__description">{description}</p> : null}
      {action ? <div className="ds-empty-state__action">{action}</div> : null}
    </div>
  )
}
