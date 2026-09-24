import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, Checkbox, ConfirmDialog, Input, Modal, Select, Spinner, Textarea } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { KITCHEN_AREA_ICONS } from '@/modules/kitchen/constants/kitchen.constants'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import {
  settingsResolver,
  kitchenAreaSchema,
  generalSchema,
  type KitchenAreaFormValues,
  type GeneralFormValues,
} from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { slugify } from '@/utils/slugify'
import { getErrorMessage } from '@/utils/errorHandler'
import type { KitchenArea, KitchenAreaColor } from '@/modules/settings/types/settings.types'

const COLOR_OPTIONS: { value: KitchenAreaColor; label: string }[] = [
  { value: 'red', label: 'Rojo' },
  { value: 'blue', label: 'Azul' },
  { value: 'green', label: 'Verde' },
  { value: 'orange', label: 'Naranja' },
  { value: 'purple', label: 'Morado' },
  { value: 'amber', label: 'Ámbar' },
]

export function SettingsKitchenPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [editor, setEditor] = useState<KitchenArea | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<KitchenArea | null>(null)

  const areasQuery = useQuery({
    queryKey: queryKeys.settings.kitchenAreas,
    queryFn: settingsService.listKitchenAreas,
  })

  const generalQuery = useQuery({
    queryKey: queryKeys.settings.general,
    queryFn: settingsService.getGeneral,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteKitchenArea(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.kitchenAreas })
      setToDelete(null)
      showSuccess('Área de cocina eliminada.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  if (areasQuery.isLoading) {
    return <Spinner size="md" label="Cargando áreas de cocina" />
  }

  const areas = [...(areasQuery.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'))

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Áreas de preparación"
        description="Estaciones de cocina. Cada producto se asocia a un área; la comanda no se parte."
        actions={
          <Button size="sm" onClick={() => setEditor('new')}>
            <Plus size={16} aria-hidden /> Nueva área
          </Button>
        }
      >
        <div className="settings-area-grid">
          {areas.map((area) => (
            <article key={area.id} className="settings-area-card">
              <div className="settings-area-card__top">
                <p className="settings-area-card__name">
                  <span className={`settings-dot settings-dot--${area.color}`} aria-hidden />
                  {area.name}
                </p>
                <span className="settings-slug">{area.slug}</span>
              </div>
              {area.description ? <p className="settings-muted">{area.description}</p> : null}
              <p className="settings-area-card__stat">
                <span className="settings-muted">Tiempo objetivo:</span>
                <strong>{area.targetTimeMinutes} min</strong>
              </p>
              <p className="settings-area-card__stat">
                <span className="settings-muted">Estado:</span>
                <strong>{area.isActive ? 'Activa' : 'Inactiva'}</strong>
              </p>
              <div className="settings-row-actions">
                <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${area.name}`} onClick={() => setEditor(area)}>
                  <Pencil size={16} />
                </button>
                <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${area.name}`} onClick={() => setToDelete(area)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </SettingsSection>

      {generalQuery.data ? (
        <KitchenTimesForm
          values={generalQuery.data}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.settings.general })
            showSuccess('Tiempos y modo de servicio guardados.')
          }}
          onError={showError}
        />
      ) : null}

      <KitchenAreaModal
        open={editor !== null}
        area={editor === 'new' ? null : editor}
        nextOrder={areas.length + 1}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.kitchenAreas })
          setEditor(null)
          showSuccess('Área de cocina guardada.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar área"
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

function KitchenTimesForm({
  values,
  onSaved,
  onError,
}: {
  values: GeneralFormValues
  onSaved: () => void
  onError: (message: string) => void
}) {
  const form = useForm<GeneralFormValues>({
    resolver: settingsResolver<GeneralFormValues>(generalSchema),
    values,
  })

  const mutation = useMutation({
    mutationFn: settingsService.updateGeneral,
    onSuccess: onSaved,
    onError: (error) => onError(getErrorMessage(error)),
  })

  return (
    <>
      <SettingsSection title="Tiempos y alertas" description="Semáforo de preparación y tolerancia de coordinación. Se puede sobreescribir por producto más adelante.">
        <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
          <Input label="Normal hasta (%)" type="number" error={form.formState.errors.semaphoreWarningPercent?.message} {...form.register('semaphoreWarningPercent')} />
          <Input label="Advertencia hasta (%)" type="number" error={form.formState.errors.semaphoreDelayPercent?.message} {...form.register('semaphoreDelayPercent')} />
          <Input label="Tolerancia coordinación (min)" type="number" error={form.formState.errors.coordinationToleranceMinutes?.message} {...form.register('coordinationToleranceMinutes')} />
          <Input label="Tiempo prep. por defecto (min)" type="number" error={form.formState.errors.defaultPrepTimeMinutes?.message} {...form.register('defaultPrepTimeMinutes')} />
        </form>
        <p className="settings-muted">Después del porcentaje de advertencia el plato se marca DEMORADO. 0–{form.getValues('semaphoreWarningPercent')}% normal, &gt;{form.getValues('semaphoreWarningPercent')}–{form.getValues('semaphoreDelayPercent')}% por vencer, &gt;{form.getValues('semaphoreDelayPercent')}% demorado.</p>
      </SettingsSection>
      <SettingsSection title="Modo de servicio predeterminado" description="Se aplica al abrir una mesa. El mesero puede cambiarlo si está permitido.">
        <div className="kitchen-service-mode">
          <label>
            <input type="radio" value="AS_READY" checked={form.watch('defaultServiceMode') === 'AS_READY'} onChange={() => form.setValue('defaultServiceMode', 'AS_READY', { shouldDirty: true })} />
            Servir platos al estar listos
          </label>
          <label>
            <input type="radio" value="COORDINATED" checked={form.watch('defaultServiceMode') === 'COORDINATED'} onChange={() => form.setValue('defaultServiceMode', 'COORDINATED', { shouldDirty: true })} />
            Coordinar platos por tiempo
          </label>
          <Checkbox
            label="Permitir cambiar modo al abrir mesa"
            checked={form.watch('allowChangeServiceModeOnOpen')}
            onChange={(event) => form.setValue('allowChangeServiceModeOnOpen', event.target.checked, { shouldDirty: true })}
          />
        </div>
        <Button
          onClick={form.handleSubmit((payload) => {
            if (!mutation.isPending) mutation.mutate(payload)
          })}
          loading={mutation.isPending}
        >
          Guardar tiempos y servicio
        </Button>
      </SettingsSection>
    </>
  )
}

function KitchenAreaModal({
  open,
  area,
  nextOrder,
  onClose,
  onSaved,
}: {
  open: boolean
  area: KitchenArea | null
  nextOrder: number
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<KitchenAreaFormValues>({
    resolver: settingsResolver<KitchenAreaFormValues>(kitchenAreaSchema),
    values: {
      name: area?.name ?? '',
      slug: area?.slug ?? '',
      description: area?.description ?? '',
      icon: area?.icon ?? 'utensils',
      color: area?.color ?? 'red',
      sortOrder: area?.sortOrder ?? nextOrder,
      isActive: area?.isActive ?? true,
      targetTimeMinutes: area?.targetTimeMinutes ?? 15,
      warningPercent: area?.warningPercent ?? 70,
      delayPercent: area?.delayPercent ?? 100,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()

  const mutation = useMutation({
    mutationFn: (values: KitchenAreaFormValues) =>
      area ? settingsService.updateKitchenArea(area.id, values) : settingsService.createKitchenArea(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el área.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={area ? 'Editar área de cocina' : 'Nueva área de cocina'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={form.handleSubmit((values) => {
              if (!mutation.isPending) mutation.mutate(values)
            })}
            loading={mutation.isPending}
            disabled={mutation.isPending}
          >
            Guardar área
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input
          label="Nombre"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
          onBlur={(event) => {
            void form.register('name').onBlur(event)
            if (!form.getValues('slug')) {
              form.setValue('slug', slugify(event.target.value))
            }
          }}
        />
        <Input label="Código / identificador" error={form.formState.errors.slug?.message} {...form.register('slug')} />
        <div className="settings-span-2">
          <Textarea label="Descripción" rows={2} {...form.register('description')} />
        </div>
        <Select label="Icono" options={[...KITCHEN_AREA_ICONS]} error={form.formState.errors.icon?.message} {...form.register('icon')} />
        <Select label="Color KDS" options={COLOR_OPTIONS} error={form.formState.errors.color?.message} {...form.register('color')} />
        <Input label="Orden" type="number" error={form.formState.errors.sortOrder?.message} {...form.register('sortOrder')} />
        <Input label="Tiempo objetivo (min)" type="number" error={form.formState.errors.targetTimeMinutes?.message} {...form.register('targetTimeMinutes')} />
        <Input label="Advertencia (%)" type="number" error={form.formState.errors.warningPercent?.message} {...form.register('warningPercent')} />
        <Input label="Demora (%)" type="number" error={form.formState.errors.delayPercent?.message} {...form.register('delayPercent')} />
        <Checkbox
          label="Área activa"
          checked={form.watch('isActive')}
          onChange={(event) => form.setValue('isActive', event.target.checked, { shouldDirty: true })}
        />
      </form>
    </Modal>
  )
}
