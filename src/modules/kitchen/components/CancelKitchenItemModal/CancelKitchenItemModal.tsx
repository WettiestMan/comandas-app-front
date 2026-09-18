import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Modal, Select, Textarea } from '@/design-system'
import type { KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import type { Reason } from '@/modules/settings/types/settings.types'
import { cancelItemSchema, tablesResolver, type CancelItemFormValues } from '@/modules/tables/schemas/tables.schemas'

interface CancelKitchenItemModalProps {
  item: KitchenItem | null
  mode: 'cancel' | 'reject'
  reasons: Reason[]
  loading?: boolean
  onClose: () => void
  onConfirm: (values: CancelItemFormValues & { reasonName: string }) => Promise<void>
}

export function CancelKitchenItemModal({ item, mode, reasons, loading, onClose, onConfirm }: CancelKitchenItemModalProps) {
  const [ackPrep, setAckPrep] = useState(false)
  const form = useForm<CancelItemFormValues>({
    resolver: tablesResolver(cancelItemSchema),
    values: { reasonId: '', note: '' },
  })
  const inPrep = item?.status === 'IN_PREPARATION'
  const needsAck = mode === 'cancel' && inPrep && !ackPrep
  const selected = reasons.find((reason) => reason.id === form.watch('reasonId'))

  return (
    <Modal
      open={Boolean(item)}
      onClose={() => {
        setAckPrep(false)
        onClose()
      }}
      title={mode === 'reject' ? 'Rechazar preparación' : 'Cancelar plato'}
      description={mode === 'reject' ? 'La cocina no puede preparar este ítem. No es una cancelación de pedido.' : undefined}
      footer={
        needsAck ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Volver
            </Button>
            <Button variant="danger" onClick={() => setAckPrep(true)}>
              Continuar cancelación
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Volver
            </Button>
            <Button
              variant="danger"
              loading={loading}
              onClick={form.handleSubmit(async (values) => {
                await onConfirm({ ...values, reasonName: selected?.name ?? '' })
                setAckPrep(false)
              })}
            >
              {mode === 'reject' ? 'Rechazar plato' : 'Confirmar cancelación'}
            </Button>
          </>
        )
      }
    >
      {item && needsAck ? (
        <div className="kitchen-warning">
          <strong>El plato ya está en preparación</strong>
          <p>Los insumos pueden haber sido consumidos. Esta cancelación podría generar una merma. El backend registrará la merma cuando exista inventario.</p>
        </div>
      ) : null}
      {item && !needsAck ? (
        <form className="settings-stack" onSubmit={(event) => event.preventDefault()}>
          <p>
            {item.quantity} × {item.product.name}
          </p>
          <Select
            label="Motivo"
            placeholder="Selecciona un motivo"
            options={reasons.filter((reason) => reason.isActive).map((reason) => ({ value: reason.id, label: reason.name }))}
            error={form.formState.errors.reasonId?.message}
            {...form.register('reasonId')}
          />
          <Textarea
            label={selected?.requiresNote ? 'Observación (obligatoria)' : 'Observación'}
            error={form.formState.errors.note?.message}
            {...form.register('note')}
          />
        </form>
      ) : null}
    </Modal>
  )
}
