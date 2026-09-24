import type { ReactNode } from 'react'

interface SettingsSectionProps {
  title: string
  description?: string
  actions?: ReactNode
  children: ReactNode
}

export function SettingsSection({ title, description, actions, children }: SettingsSectionProps) {
  return (
    <section className="settings-card">
      <header className="settings-card__header">
        <div>
          <h3 className="settings-card__title">{title}</h3>
          {description ? <p className="settings-card__description">{description}</p> : null}
        </div>
        {actions ? <div className="settings-card__actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  )
}
