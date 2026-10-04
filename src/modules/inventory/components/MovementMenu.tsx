import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button, Can } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'

interface MovementMenuProps {
  onReceipt: () => void
  onAdjustment: () => void
}

export function MovementMenu({ onReceipt, onAdjustment }: MovementMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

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

  return (
    <Can anyOf={[PERMISSIONS.INVENTARIO_COMPRAS, PERMISSIONS.INVENTARIO_AJUSTAR]}>
      <div className="inventory-action-menu" ref={rootRef}>
        <Button
          variant="secondary"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          Registrar movimiento
          <ChevronDown size={16} aria-hidden />
        </Button>
        {open ? (
          <div className="inventory-action-menu__list" role="menu">
            <Can permission={PERMISSIONS.INVENTARIO_COMPRAS}>
              <button
                type="button"
                role="menuitem"
                className="inventory-action-menu__item"
                onClick={() => {
                  setOpen(false)
                  onReceipt()
                }}
              >
                Ingreso
              </button>
            </Can>
            <Can permission={PERMISSIONS.INVENTARIO_AJUSTAR}>
              <button
                type="button"
                role="menuitem"
                className="inventory-action-menu__item"
                onClick={() => {
                  setOpen(false)
                  onAdjustment()
                }}
              >
                Ajuste
              </button>
            </Can>
          </div>
        ) : null}
      </div>
    </Can>
  )
}
