import { NavLink } from 'react-router-dom'
import type { IconComponent } from '@/types/common.types'

export interface TabItem {
  key: string
  label: string
  to: string
  icon?: IconComponent
  /** Small warning dot next to the label (e.g. a tab with pending setup). */
  attention?: boolean
}

export interface TabsProps {
  items: TabItem[]
  /** Matches routes nested one level deeper than `to` as active too (default true). */
  end?: boolean
}

/**
 * Horizontally scrollable tab bar backed by `NavLink`, so each tab is a real
 * (bookmarkable, back-button-friendly) route instead of client-only state.
 */
export function Tabs({ items, end = false }: TabsProps) {
  return (
    <div className="ds-tabs" role="tablist" aria-label="Secciones de configuración">
      {items.map(({ key, label, to, icon: Icon, attention }) => (
        <NavLink
          key={key}
          to={to}
          end={end}
          className={({ isActive }) => `ds-tabs__item${isActive ? ' ds-tabs__item--active' : ''}`}
        >
          {Icon ? <Icon size={16} aria-hidden /> : null}
          <span>{label}</span>
          {attention ? <span className="ds-tabs__attention" aria-hidden /> : null}
        </NavLink>
      ))}
    </div>
  )
}
