import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LogOut } from 'lucide-react'
import { Avatar } from '@/design-system/atoms/Avatar'
import { Spinner } from '@/design-system/atoms/Spinner'

export interface UserMenuProps {
  name: string
  roleLabel?: string
  onLogout: () => void
  isLoggingOut?: boolean
}

export function UserMenu({ name, roleLabel, onLogout, isLoggingOut = false }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  return (
    <div className="ds-user-menu" ref={containerRef}>
      <button
        type="button"
        className="ds-user-menu__trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={name} size="md" />
        <span className="ds-user-menu__info">
          <span className="ds-user-menu__name">{name}</span>
          {roleLabel ? <span className="ds-user-menu__role">{roleLabel}</span> : null}
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>

      {open ? (
        <div className="ds-user-menu__dropdown" role="menu">
          <button
            type="button"
            role="menuitem"
            className="ds-user-menu__dropdown-item"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? <Spinner size="sm" label="Cerrando sesión" /> : <LogOut size={16} aria-hidden />}
            <span>Cerrar sesión</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
