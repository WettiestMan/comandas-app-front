import { useEffect, useId, useMemo, useRef, useState } from 'react'

export interface InventorySearchOption {
  value: string
  label: string
}

interface InventorySearchSelectProps {
  label: string
  value: string
  options: InventorySearchOption[]
  placeholder?: string
  error?: string
  disabled?: boolean
  onChange: (value: string) => void
}

export function InventorySearchSelect({
  label,
  value,
  options,
  placeholder = 'Buscar…',
  error,
  disabled,
  onChange,
}: InventorySearchSelectProps) {
  const inputId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useEffect(() => {
    if (!open) return

    function handleClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return options
    return options.filter((option) => option.label.toLowerCase().includes(term))
  }, [options, query])

  return (
    <div className={`ds-input inventory-search-select${open ? ' inventory-search-select--open' : ''}`} ref={rootRef}>
      <span className="ds-input__label">{label}</span>
      <span className="ds-input__wrapper">
        <input
          id={inputId}
          className={`ds-input__control${error ? ' ds-input__control--error' : ''}`}
          value={open ? query : selected?.label ?? ''}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          aria-invalid={Boolean(error) || undefined}
          aria-expanded={open}
          aria-controls={`${inputId}-list`}
          role="combobox"
          onFocus={() => {
            if (!disabled) setOpen(true)
          }}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
            if (value) onChange('')
          }}
        />
      </span>
      {open ? (
        <ul id={`${inputId}-list`} className="inventory-search-select__list" role="listbox">
          {filtered.length === 0 ? (
            <li className="inventory-search-select__empty">Sin coincidencias</li>
          ) : (
            filtered.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  className={`inventory-search-select__option${option.value === value ? ' is-selected' : ''}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
      {error ? (
        <span id={`${inputId}-error`} className="ds-input__error">
          {error}
        </span>
      ) : null}
    </div>
  )
}
