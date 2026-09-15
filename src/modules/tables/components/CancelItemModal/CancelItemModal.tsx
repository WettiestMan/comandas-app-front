import { useForm, useWatch } from 'react-hook-form'
import { Button, ConfirmDialog, Modal, Select, Textarea } from '@/design-system'
import { cancelItemSchema, tablesResolver, type CancelItemFormValues } from '@/modules/tables/schemas/tables.schemas'
import type { OrderItem } from '@/modules/tables/types'
import type { Reason } from '@/modules/settings/types/settings.types'

interface CancelItemModalProps {
  item: OrderItem | null
  reasons: Reason[]
  loading?: boolean
  onClose: () => void
  onConfirm: (values: CancelItemFormValues) => Promise<void>
}

export function CancelItemModal({ item, reasons, loading, onClose, onConfirm }: CancelItemModalProps) {
  const form = useForm<CancelItemFormValues>({
    resolver: tablesResolver(cancelItemSchema),
    defaultValues: { reasonId: '', note: '' },
  })
  const reasonId = useWatch({ control: form.control, name: 'reasonId' })
  const selected = reasons.find((reason) => reason.id === reasonId)
  const inPrep = item?.status === 'IN_PREPARATION'

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title="Cancelar producto"
      description={
        inPrep
          ? 'Este producto ya está en preparación. Cancelarlo puede generar merma.'
          : 'Se solicitará un motivo. La comanda de cocina no se reescribe: el ítem queda anulado.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Volver
          </Button>
          <Button
            variant="danger"
            loading={loading}
            onClick={form.handleSubmit(onConfirm)}
          >
            Confirmar cancelación
          </Button>
        </>
      }
    >
      {item ? (
        <form className="auth-form" onSubmit={(event) => event.preventDefault()}>
          <p>
            {item.quantity}× {item.productName}
          </p>
          {inPrep ? (
            <div className="tables-warning">
              <p className="tables-warning__title">Advertencia de merma</p>
              <p>El plato puede haberse empezado a preparar. Registra el motivo para inventario.</p>
            </div>
          ) : null}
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

interface CloseTableModalProps {
  open: boolean
  loading?: boolean
  summary: {
    openedAt: string
    closedPreview: string
    duration: string
    dinerCount: number
    total: number
    commands: number
  } | null
  onClose: () => void
  onConfirm: () => void
}

export function CloseTableModal({ open, loading, summary, onClose, onConfirm }: CloseTableModalProps) {
  return (
    <ConfirmDialog
      open={open}
      title="¿Cerrar y liberar mesa?"
      description={
        summary
          ? `Apertura ${summary.openedAt} · Duración ${summary.duration} · ${summary.dinerCount} comensales · ${summary.commands} comandas · Total ${summary.closedPreview}.`
          : undefined
      }
      confirmLabel="Cerrar mesa"
      isLoading={loading}
      onCancel={onClose}
      onConfirm={onConfirm}
    />
  )
}
