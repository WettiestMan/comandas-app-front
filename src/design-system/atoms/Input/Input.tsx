import type { InputHTMLAttributes, ReactNode } from 'react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  /** Small icon rendered inside the field, left-aligned (e.g. mail/lock icons). */
  leadingIcon?: ReactNode
  /** Interactive element rendered inside the field, right-aligned (e.g. show/hide password). */
  trailingAction?: ReactNode
}

export function Input({
  label,
  error,
  hint,
  leadingIcon,
  trailingAction,
  id,
  className = '',
  disabled,
  ...props
}: InputProps) {
  const inputId = id ?? props.name

  return (
    <label className={`ds-input ${className}`.trim()} htmlFor={inputId}>
      {label ? <span className="ds-input__label">{label}</span> : null}
      <span className="ds-input__wrapper">
        {leadingIcon ? (
          <span className="ds-input__icon ds-input__icon--leading" aria-hidden>
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={inputId}
          className={`ds-input__control${leadingIcon ? ' ds-input__control--with-leading-icon' : ''}${trailingAction ? ' ds-input__control--with-trailing-action' : ''}${error ? ' ds-input__control--error' : ''}`}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error && inputId ? `${inputId}-error` : undefined}
          {...props}
        />
        {trailingAction ? <span className="ds-input__action">{trailingAction}</span> : null}
      </span>
      {hint && !error ? <span className="ds-input__hint">{hint}</span> : null}
      {error ? (
        <span id={inputId ? `${inputId}-error` : undefined} className="ds-input__error">
          {error}
        </span>
      ) : null}
    </label>
  )
}
