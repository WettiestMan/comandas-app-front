import type { SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string
  error?: string
  hint?: string
  options: SelectOption[]
  /** Rendered as a disabled first option when the field has no value yet. */
  placeholder?: string
}

export function Select({
  label,
  error,
  hint,
  options,
  placeholder,
  id,
  className = '',
  disabled,
  ...props
}: SelectProps) {
  const selectId = id ?? props.name

  return (
    <label className={`ds-input ${className}`.trim()} htmlFor={selectId}>
      {label ? <span className="ds-input__label">{label}</span> : null}
      <span className="ds-input__wrapper">
        <select
          id={selectId}
          className={`ds-input__control ds-select__control${error ? ' ds-input__control--error' : ''}`}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error && selectId ? `${selectId}-error` : undefined}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
      </span>
      {hint && !error ? <span className="ds-input__hint">{hint}</span> : null}
      {error ? (
        <span id={selectId ? `${selectId}-error` : undefined} className="ds-input__error">
          {error}
        </span>
      ) : null}
    </label>
  )
}
