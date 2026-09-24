import { ConfirmDialog } from '@/design-system'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'

export function ReleaseCoordinationModal({
  item,
  remaining,
  loading,
  onCancel,
  onConfirm,
}: {
  item: KitchenItem | null
  remaining: string[]
  loading?: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <ConfirmDialog
      open={Boolean(item)}
      title="Liberar plato ahora"
      description={
        item
          ? `El resto de platos de este tiempo aún no está listo (${remaining.join(', ') || 'pendientes'}). ¿Desea liberar ${item.product.name} para servicio?`
          : undefined
      }
      confirmLabel="Liberar plato"
      isLoading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  )
}
