import type { TextareaHTMLAttributes } from 'react'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export function Textarea({
  label,
  error,
  hint,
  id,
  className = '',
  disabled,
  rows = 3,
  ...props
}: TextareaProps) {
  const textareaId = id ?? props.name

  return (
    <label className={`ds-input ${className}`.trim()} htmlFor={textareaId}>
      {label ? <span className="ds-input__label">{label}</span> : null}
      <textarea
        id={textareaId}
        rows={rows}
        className={`ds-input__control ds-textarea__control${error ? ' ds-input__control--error' : ''}`}
        disabled={disabled}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error && textareaId ? `${textareaId}-error` : undefined}
        {...props}
      />
      {hint && !error ? <span className="ds-input__hint">{hint}</span> : null}
      {error ? (
        <span id={textareaId ? `${textareaId}-error` : undefined} className="ds-input__error">
          {error}
        </span>
      ) : null}
    </label>
  )
}
