export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  /** Visually hides `label` while keeping it for screen readers. */
  hideLabel?: boolean
  disabled?: boolean
  id?: string
  name?: string
}

export function Switch({
  checked,
  onChange,
  label,
  hideLabel = false,
  disabled = false,
  id,
  name,
}: SwitchProps) {
  return (
    <label className={`ds-switch${disabled ? ' ds-switch--disabled' : ''}`} htmlFor={id}>
      <input
        type="checkbox"
        id={id}
        name={name}
        className="ds-switch__input"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="ds-switch__track" aria-hidden>
        <span className="ds-switch__thumb" />
      </span>
      {label ? <span className={hideLabel ? 'ds-switch__label--hidden' : 'ds-switch__label'}>{label}</span> : null}
    </label>
  )
}
