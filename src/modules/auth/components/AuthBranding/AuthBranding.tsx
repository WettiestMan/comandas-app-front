import { Coffee } from 'lucide-react'
import { appConfig } from '@/config/app.config'

/** Logo + app name shown at the top of the Login screen. */
export function AuthBranding() {
  return (
    <div className="ds-auth-template__brand">
      <span className="ds-auth-template__brand-icon">
        <Coffee size={24} aria-hidden />
      </span>
      <h1 className="ds-auth-template__brand-name">{appConfig.appName}</h1>
      <p className="ds-auth-template__brand-tagline">{appConfig.description}</p>
    </div>
  )
}
