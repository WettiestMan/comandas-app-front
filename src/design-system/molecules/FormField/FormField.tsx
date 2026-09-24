import type { ReactNode } from 'react'

export interface FormFieldProps {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  children: ReactNode
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
}: FormFieldProps) {
  return (
    <div className="ds-form-field">
      <label className="ds-form-field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error ? <p className="ds-form-field__hint">{hint}</p> : null}
      {error ? <p className="ds-form-field__error">{error}</p> : null}
    </div>
  )
}
