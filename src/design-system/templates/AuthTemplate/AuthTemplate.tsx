import type { ReactNode } from 'react'

export interface AuthTemplateProps {
  children: ReactNode
}

/** Generic centered white card used by every screen inside `AuthLayout`. */
export function AuthTemplate({ children }: AuthTemplateProps) {
  return <div className="ds-auth-template__card">{children}</div>
}
