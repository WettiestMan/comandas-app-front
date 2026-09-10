import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, ConfirmDialog, Input, Modal, Select, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, kitchenAreaSchema, type KitchenAreaFormValues } from '@/modules/settings/schemas/settings.schemas'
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

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Áreas de Preparación y Tiempos de KDS"
        description="Estaciones de cocina, colores de comanda y semáforos de advertencia."
        actions={
          <Button size="sm" onClick={() => setEditor('new')}>
            <Plus size={16} aria-hidden /> Nueva área
          </Button>
        }
      >
        <div className="settings-area-grid">
          {areasQuery.data?.map((area) => (
            <article key={area.id} className="settings-area-card">
              <div className="settings-area-card__top">
                <p className="settings-area-card__name">
                  <span className={`settings-dot settings-dot--${area.color}`} aria-hidden />
                  {area.name}
                </p>
                <span className="settings-slug">{area.slug}</span>
              </div>
              <p className="settings-area-card__stat">
                <span className="settings-muted">Tiempo Objetivo:</span>
                <strong>{area.targetTimeMinutes} min</strong>
              </p>
              <p className="settings-area-card__stat">
                <span className="settings-muted">Advertencia:</span>
                <strong>{area.warningPercent}%</strong>
              </p>
              <p className="settings-area-card__stat">
                <span className="settings-muted">Demora:</span>
                <strong>{area.delayPercent}%</strong>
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

      <KitchenAreaModal
        open={editor !== null}
        area={editor === 'new' ? null : editor}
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

function KitchenAreaModal({
  open,
  area,
  onClose,
  onSaved,
}: {
  open: boolean
  area: KitchenArea | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<KitchenAreaFormValues>({
    resolver: settingsResolver<KitchenAreaFormValues>(kitchenAreaSchema),
    values: {
      name: area?.name ?? '',
      slug: area?.slug ?? '',
      color: area?.color ?? 'red',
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
        <Input label="Identificador (slug)" error={form.formState.errors.slug?.message} {...form.register('slug')} />
        <Select label="Color KDS" options={COLOR_OPTIONS} error={form.formState.errors.color?.message} {...form.register('color')} />
        <Input label="Tiempo objetivo (min)" type="number" error={form.formState.errors.targetTimeMinutes?.message} {...form.register('targetTimeMinutes')} />
        <Input label="Advertencia (%)" type="number" error={form.formState.errors.warningPercent?.message} {...form.register('warningPercent')} />
        <Input label="Demora (%)" type="number" error={form.formState.errors.delayPercent?.message} {...form.register('delayPercent')} />
      </form>
    </Modal>
  )
}
