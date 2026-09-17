import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, ConfirmDialog, Input, Modal, Select, Spinner, Switch } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, reasonSchema, type ReasonFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { Reason, ReasonKind } from '@/modules/settings/types/settings.types'

export function SettingsReasonsPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [editor, setEditor] = useState<{ kind: ReasonKind; reason: Reason | null } | null>(null)
  const [toDelete, setToDelete] = useState<Reason | null>(null)

  const reasonsQuery = useQuery({
    queryKey: queryKeys.settings.reasons,
    queryFn: () => settingsService.listReasons(),
  })

  const toggleMutation = useMutation({
    mutationFn: (reason: Reason) => settingsService.updateReason(reason.id, { ...reason, isActive: !reason.isActive }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.reasons })
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteReason(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.reasons })
      setToDelete(null)
      showSuccess('Motivo eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const cancellations = reasonsQuery.data?.filter((item) => item.kind === 'cancellation') ?? []
  const wastes = reasonsQuery.data?.filter((item) => item.kind === 'waste') ?? []

  if (reasonsQuery.isLoading) {
    return <Spinner size="md" label="Cargando motivos" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <div className="settings-grid settings-grid--2">
        <ReasonList
          title="Motivos de Cancelación de Comanda"
          items={cancellations}
          onAdd={() => setEditor({ kind: 'cancellation', reason: null })}
          onEdit={(reason) => setEditor({ kind: 'cancellation', reason })}
          onToggle={(reason) => toggleMutation.mutate(reason)}
          onDelete={setToDelete}
          toggling={toggleMutation.isPending}
        />
        <ReasonList
          title="Motivos de Merma de Insumo"
          items={wastes}
          onAdd={() => setEditor({ kind: 'waste', reason: null })}
          onEdit={(reason) => setEditor({ kind: 'waste', reason })}
          onToggle={(reason) => toggleMutation.mutate(reason)}
          onDelete={setToDelete}
          toggling={toggleMutation.isPending}
        />
      </div>

      <ReasonModal
        open={editor !== null}
        kind={editor?.kind ?? 'cancellation'}
        reason={editor?.reason ?? null}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.reasons })
          setEditor(null)
          showSuccess('Motivo guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar motivo"
        description={toDelete ? `¿Eliminar “${toDelete.name}”?` : undefined}
        confirmLabel="Eliminar"
        destructive
        isLoading={deleteMutation.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete && !deleteMutation.isPending) deleteMutation.mutate(toDelete.id)
        }}
      />
    </div>
  )
}

function ReasonList({
  title,
  items,
  onAdd,
  onEdit,
  onToggle,
  onDelete,
  toggling,
}: {
  title: string
  items: Reason[]
  onAdd: () => void
  onEdit: (reason: Reason) => void
  onToggle: (reason: Reason) => void
  onDelete: (reason: Reason) => void
  toggling: boolean
}) {
  return (
    <SettingsSection
      title={title}
      actions={
        <Button size="sm" variant="secondary" onClick={onAdd}>
          <Plus size={16} /> Registrar Motivo
        </Button>
      }
    >
      {items.map((reason) => (
        <div key={reason.id} className="settings-reason-row">
          <button type="button" className="settings-reason-row__info" onClick={() => onEdit(reason)} style={{ background: 'none', border: 0, textAlign: 'left', cursor: 'pointer' }}>
            <strong>{reason.name}</strong>
            <span className="settings-reason-row__code">{reason.code}</span>
          </button>
          <div className="settings-row-actions">
            {reason.requiresNote ? <Badge variant="warning">Req. nota</Badge> : null}
            <Switch hideLabel label={`Activar ${reason.name}`} checked={reason.isActive} disabled={toggling} onChange={() => onToggle(reason)} />
            <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${reason.name}`} onClick={() => onEdit(reason)}>
              <Pencil size={16} />
            </button>
            <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${reason.name}`} onClick={() => onDelete(reason)}>
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      ))}
    </SettingsSection>
  )
}

function ReasonModal({
  open,
  kind,
  reason,
  onClose,
  onSaved,
}: {
  open: boolean
  kind: ReasonKind
  reason: Reason | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<ReasonFormValues>({
    resolver: settingsResolver<ReasonFormValues>(reasonSchema),
    values: {
      kind: reason?.kind ?? kind,
      code: reason?.code ?? '',
      name: reason?.name ?? '',
      description: reason?.description ?? '',
      requiresNote: reason?.requiresNote ?? false,
      isActive: reason?.isActive ?? true,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const mutation = useMutation({
    mutationFn: (values: ReasonFormValues) =>
      reason ? settingsService.updateReason(reason.id, values) : settingsService.createReason(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el motivo.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={reason ? 'Editar motivo' : 'Registrar motivo'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button>
          <Button onClick={form.handleSubmit((values) => !mutation.isPending && mutation.mutate(values))} loading={mutation.isPending} disabled={mutation.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form className="settings-stack" onSubmit={(event) => event.preventDefault()}>
        <Select
          label="Tipo"
          options={[
            { value: 'cancellation', label: 'Cancelación de comanda' },
            { value: 'waste', label: 'Merma de insumo' },
          ]}
          {...form.register('kind')}
        />
        <Input
          label="Código"
          hint={reason ? 'Asignado automáticamente al crear el motivo.' : 'Se genera al guardar (CAN-001 o MER-001).'}
          disabled
          readOnly
          value={reason?.code || 'Se asignará al guardar'}
        />
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Input label="Descripción" {...form.register('description')} />
        <Checkbox label="Requiere nota al aplicar" {...form.register('requiresNote')} />
        <Switch label="Activo" checked={form.watch('isActive')} onChange={(checked) => form.setValue('isActive', checked)} />
      </form>
    </Modal>
  )
}
