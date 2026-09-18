import { Button } from '@/design-system'
import { Maximize2, Minimize2 } from 'lucide-react'
import { formatTime } from '@/utils/formatTime'
import { useKitchenNow } from '@/modules/kitchen/hooks/useKitchenTimer'
import type { KitchenItem, KitchenMetrics, KitchenToast } from '@/modules/kitchen/types/kitchen.types'
import { countMetrics } from '@/modules/kitchen/utils/kitchenStatus'

interface KitchenHeaderProps {
  shiftLabel: string
  pendingOrders: number
  preparing: number
  delayed: number
  fullscreen: boolean
  toasts: KitchenToast[]
  onToggleFullscreen: () => void
  onDismissToast: (id: string) => void
}

export function KitchenHeader({
  shiftLabel,
  pendingOrders,
  preparing,
  delayed,
  fullscreen,
  toasts,
  onToggleFullscreen,
  onDismissToast,
}: KitchenHeaderProps) {
  const now = useKitchenNow()
  return (
    <header className="kitchen-header">
      <div>
        <h1 className="kitchen-header__title">Cocina / KDS</h1>
        <div className="kitchen-header__meta">
          <span>{shiftLabel}</span>
          <span>{formatTime(now)}</span>
          <span>{pendingOrders} comandas pendientes</span>
          <span>{preparing} en preparación</span>
          <span>{delayed} demoradas</span>
        </div>
      </div>
      <div className="kitchen-header__actions">
        <div className="kitchen-toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <button key={toast.id} type="button" className="kitchen-toast" onClick={() => onDismissToast(toast.id)}>
              {toast.tableName}
              {'\n'}
              {toast.courseLabel} listos para servir
              {'\n'}
              {toast.count} plato{toast.count === 1 ? '' : 's'}
            </button>
          ))}
        </div>
        <Button variant="secondary" onClick={onToggleFullscreen}>
          {fullscreen ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
          {fullscreen ? 'Salir' : 'Pantalla completa'}
        </Button>
      </div>
    </header>
  )
}

export function KitchenMetricsRow({ items, metrics }: { items?: KitchenItem[]; metrics?: KitchenMetrics }) {
  const now = useKitchenNow()
  const values = metrics ?? countMetrics(items ?? [], now)
  return (
    <div className="kitchen-metrics">
      <article className="kitchen-metric">
        <span className="kitchen-metric__label">Pendientes</span>
        <span className="kitchen-metric__value">{values.pending}</span>
      </article>
      <article className="kitchen-metric">
        <span className="kitchen-metric__label">Preparando</span>
        <span className="kitchen-metric__value">{values.preparing}</span>
      </article>
      <article className="kitchen-metric">
        <span className="kitchen-metric__label">Listos</span>
        <span className="kitchen-metric__value">{values.ready}</span>
      </article>
      <article className="kitchen-metric kitchen-metric--delayed">
        <span className="kitchen-metric__label">Demorados</span>
        <span className="kitchen-metric__value">{values.delayed}</span>
      </article>
    </div>
  )
}
