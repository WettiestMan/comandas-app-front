import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export type ModalSize = 'sm' | 'md' | 'lg'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: ModalSize
}

const sizeClassName: Record<ModalSize, string> = {
  sm: 'ds-modal__panel--sm',
  md: 'ds-modal__panel--md',
  lg: 'ds-modal__panel--lg',
}

/**
 * Generic accessible modal: closes on Escape or overlay click, locks body
 * scroll while open, and focuses the panel on mount. Rendered through a
 * portal so it always stacks above the app shell (sidebar/navbar).
 */
export function Modal({ open, onClose, title, description, children, footer, size = 'md' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) {
    return null
  }

  return createPortal(
    <div className="ds-modal">
      <button type="button" className="ds-modal__overlay" aria-label="Cerrar" onClick={onClose} />
      <div
        ref={panelRef}
        className={`ds-modal__panel ${sizeClassName[size]}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="ds-modal__header">
          <div>
            <h2 id={titleId} className="ds-modal__title">
              {title}
            </h2>
            {description ? <p className="ds-modal__description">{description}</p> : null}
          </div>
          <button type="button" className="ds-modal__close" onClick={onClose} aria-label="Cerrar">
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="ds-modal__body">{children}</div>
        {footer ? <div className="ds-modal__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
