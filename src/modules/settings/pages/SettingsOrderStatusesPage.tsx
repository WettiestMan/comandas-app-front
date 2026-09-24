import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, ConfirmDialog, Input, Modal, Select, Spinner, Switch } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, orderStatusSchema, type OrderStatusFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { OrderStatus, OrderStatusColor } from '@/modules/settings/types/settings.types'

const COLOR_OPTIONS: { value: OrderStatusColor; label: string }[] = [
  { value: 'blue', label: 'Azul' },
  { value: 'orange', label: 'Naranja' },
  { value: 'green', label: 'Verde' },
  { value: 'slate', label: 'Gris' },
  { value: 'red', label: 'Rojo' },
  { value: 'purple', label: 'Morado' },
]

export function SettingsOrderStatusesPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [editor, setEditor] = useState<OrderStatus | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<OrderStatus | null>(null)

  const statusesQuery = useQuery({
    queryKey: queryKeys.settings.orderStatuses,
    queryFn: settingsService.listOrderStatuses,
  })

  const toggleMutation = useMutation({
    mutationFn: (status: OrderStatus) =>
      settingsService.updateOrderStatus(status.id, { name: status.name, color: status.color, isVisible: !status.isVisible }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.orderStatuses })
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const reorderMutation = useMutation({
    mutationFn: settingsService.reorderOrderStatuses,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.orderStatuses })
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteOrderStatus(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.orderStatuses })
      setToDelete(null)
      showSuccess('Estado eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const statuses = statusesQuery.data ?? []
  const visibleFlow = statuses.filter((item) => item.isVisible)

  function move(id: string, direction: -1 | 1) {
    const ids = statuses.map((item) => item.id)
    const index = ids.indexOf(id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= ids.length) return
    const current = ids[index]
    const other = ids[target]
    if (!current || !other) return
    ids[index] = other
    ids[target] = current
    reorderMutation.mutate(ids)
  }

  if (statusesQuery.isLoading) {
    return <Spinner size="md" label="Cargando estados de pedido" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <div className="settings-grid settings-grid--2">
        <SettingsSection
          title="Estados del Pedido"
          actions={
            <Button size="sm" onClick={() => setEditor('new')}>
              <Plus size={16} /> Agregar nuevo estado
            </Button>
          }
        >
          <table className="ds-table">
            <thead>
              <tr>
                <th aria-label="Orden" />
                <th>Nombre de Estado</th>
                <th>Representación Visual</th>
                <th>Orden en Flujo</th>
                <th>Visibilidad</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {statuses.map((status, index) => (
                <tr key={status.id}>
                  <td>
                    <span className="settings-drag-handle" aria-hidden>
                      <GripVertical size={16} />
                    </span>
                  </td>
                  <td>{status.name}</td>
                  <td>
                    <span className={`settings-status-pill settings-status-pill--${status.color}`}>
                      <span className={`settings-dot settings-dot--${status.color}`} />
                      {status.name}
                    </span>
                  </td>
                  <td>Paso {status.flowOrder}</td>
                  <td>
                    <Switch
                      hideLabel
                      label={`Visibilidad de ${status.name}`}
                      checked={status.isVisible}
                      disabled={toggleMutation.isPending}
                      onChange={() => toggleMutation.mutate(status)}
                    />
                  </td>
                  <td>
                    <div className="settings-row-actions">
                      <button type="button" className="settings-icon-button" disabled={index === 0 || reorderMutation.isPending} onClick={() => move(status.id, -1)}>
                        Subir
                      </button>
                      <button type="button" className="settings-icon-button" disabled={index === statuses.length - 1 || reorderMutation.isPending} onClick={() => move(status.id, 1)}>
                        Bajar
                      </button>
                      <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${status.name}`} onClick={() => setEditor(status)}>
                        <Pencil size={16} />
                      </button>
                      <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${status.name}`} onClick={() => setToDelete(status)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SettingsSection>

        <SettingsSection title="Mapa de Flujo Operativo" description="Representación visual secuencial del ciclo de comanda activo.">
          <div className="settings-flow">
            {visibleFlow.map((status, index) => (
              <div key={status.id} style={{ width: '100%' }}>
                <div className="settings-flow__step">
                  <span className="settings-flow__index">{index + 1}</span>
                  <span className={`settings-status-pill settings-status-pill--${status.color}`}>{status.name}</span>
                </div>
                {index < visibleFlow.length - 1 ? <p className="settings-muted" style={{ textAlign: 'center' }}>↓</p> : null}
              </div>
            ))}
          </div>
        </SettingsSection>
      </div>

      <StatusModal
        open={editor !== null}
        status={editor === 'new' ? null : editor}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.orderStatuses })
          setEditor(null)
          showSuccess('Estado guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar estado"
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

function StatusModal({
  open,
  status,
  onClose,
  onSaved,
}: {
  open: boolean
  status: OrderStatus | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<OrderStatusFormValues>({
    resolver: settingsResolver<OrderStatusFormValues>(orderStatusSchema),
    values: {
      name: status?.name ?? '',
      color: status?.color ?? 'blue',
      isVisible: status?.isVisible ?? true,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const mutation = useMutation({
    mutationFn: (values: OrderStatusFormValues) =>
      status ? settingsService.updateOrderStatus(status.id, values) : settingsService.createOrderStatus(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el estado.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={status ? 'Editar estado' : 'Nuevo estado'}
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
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Select label="Color" options={COLOR_OPTIONS} {...form.register('color')} />
        <Switch label="Visible en el flujo operativo" checked={form.watch('isVisible')} onChange={(checked) => form.setValue('isVisible', checked)} />
      </form>
    </Modal>
  )
}
