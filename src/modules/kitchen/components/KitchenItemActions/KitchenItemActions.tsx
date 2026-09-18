import { memo } from 'react'
import { Button, Can } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'

interface KitchenItemActionsProps {
  item: KitchenItem
  busy?: boolean
  onStart: (item: KitchenItem) => void
  onReady: (item: KitchenItem) => void
  onRelease: (item: KitchenItem) => void
  onServe: (item: KitchenItem) => void
  onCancel: (item: KitchenItem) => void
  onReject: (item: KitchenItem) => void
}

export const KitchenItemActions = memo(function KitchenItemActions({
  item,
  busy,
  onStart,
  onReady,
  onRelease,
  onServe,
  onCancel,
  onReject,
}: KitchenItemActionsProps) {
  return (
    <div className="kitchen-actions">
      <Can permission={PERMISSIONS.KDS_GESTIONAR}>
        {item.status === 'PENDING' ? (
          <Button size="lg" disabled={busy} onClick={() => onStart(item)}>
            Iniciar preparación
          </Button>
        ) : null}
        {item.status === 'IN_PREPARATION' ? (
          <Button size="lg" disabled={busy} onClick={() => onReady(item)}>
            Marcar listo
          </Button>
        ) : null}
        {item.status === 'WAITING_COORDINATION' || item.status === 'READY' ? (
          <Button size="lg" variant="secondary" disabled={busy} onClick={() => onRelease(item)}>
            Liberar plato ahora
          </Button>
        ) : null}
        {item.status === 'READY_TO_SERVE' ? (
          <Button size="lg" disabled={busy} onClick={() => onServe(item)}>
            Marcar como servido
          </Button>
        ) : null}
        {item.status === 'PENDING' || item.status === 'IN_PREPARATION' ? (
          <>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onCancel(item)}>
              Cancelar
            </Button>
            <Button size="sm" variant="danger" disabled={busy} onClick={() => onReject(item)}>
              Rechazar
            </Button>
          </>
        ) : null}
      </Can>
    </div>
  )
})
