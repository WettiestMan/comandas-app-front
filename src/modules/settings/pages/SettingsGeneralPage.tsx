import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Button, Input, Spinner, Switch } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, generalSchema, type GeneralFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'

export function SettingsGeneralPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { feedback, showSuccess, applyFormErrors } = useSettingsFeedback()

  const checklistQuery = useQuery({
    queryKey: queryKeys.settings.checklist,
    queryFn: settingsService.getChecklist,
  })

  const generalQuery = useQuery({
    queryKey: queryKeys.settings.general,
    queryFn: settingsService.getGeneral,
  })

  const form = useForm<GeneralFormValues>({
    resolver: settingsResolver<GeneralFormValues>(generalSchema),
    values: generalQuery.data,
  })

  const saveMutation = useMutation({
    mutationFn: settingsService.updateGeneral,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.general })
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.checklist })
      showSuccess('Preferencias generales guardadas.')
    },
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudieron guardar las preferencias.'),
  })

  if (generalQuery.isLoading || !generalQuery.data) {
    return <Spinner size="md" label="Cargando configuración general" />
  }

  const completed = checklistQuery.data?.filter((item) => item.complete).length ?? 0
  const total = checklistQuery.data?.length ?? 0

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Checklist de puesta en marcha"
        description={`${completed} de ${total} maestros listos. Completa los pendientes para operar el local.`}
      >
        {checklistQuery.isError ? (
          <p className="settings-banner settings-banner--error">No se pudo cargar el checklist.</p>
        ) : (
          <div className="settings-checklist">
            {checklistQuery.data?.map((item) => (
              <button key={item.key} type="button" className="settings-checklist__item" onClick={() => void navigate(item.route)}>
                <span>
                  <strong>{item.label}</strong>
                  <span className="settings-card__description" style={{ display: 'block' }}>
                    {item.description}
                  </span>
                </span>
                <span
                  className={`settings-checklist__mark${item.complete ? ' settings-checklist__mark--done' : ''}`}
                  aria-label={item.complete ? 'Completado' : 'Pendiente'}
                />
              </button>
            ))}
          </div>
        )}
      </SettingsSection>

      <SettingsSection
        title="Preferencias generales"
        description="Banderas operativas del local. Esta pestaña no tenía captura de contenido; se implementa un checklist vivo más flags editables."
      >
        <form
          className="settings-stack"
          onSubmit={form.handleSubmit((values) => {
            if (!saveMutation.isPending) saveMutation.mutate(values)
          })}
          noValidate
        >
          <Switch
            label="Sistema en línea (acepta comandas)"
            checked={form.watch('systemOnline')}
            onChange={(checked) => form.setValue('systemOnline', checked, { shouldDirty: true })}
          />
          <Switch
            label="Imprimir tickets de cocina automáticamente"
            checked={form.watch('autoPrintKitchenTickets')}
            onChange={(checked) => form.setValue('autoPrintKitchenTickets', checked, { shouldDirty: true })}
          />
          <Switch
            label="Requerir confirmación del mesero al enviar comanda"
            checked={form.watch('requireWaiterConfirmation')}
            onChange={(checked) => form.setValue('requireWaiterConfirmation', checked, { shouldDirty: true })}
          />
          <Switch
            label="Permitir stock negativo"
            checked={form.watch('allowNegativeStock')}
            onChange={(checked) => form.setValue('allowNegativeStock', checked, { shouldDirty: true })}
          />
          <Input
            label="Tiempo de preparación por defecto (min)"
            type="number"
            min={1}
            error={form.formState.errors.defaultPrepTimeMinutes?.message}
            {...form.register('defaultPrepTimeMinutes')}
          />
          <div className="settings-form-actions">
            <Button type="submit" loading={saveMutation.isPending} disabled={saveMutation.isPending}>
              Guardar Cambios
            </Button>
          </div>
        </form>
      </SettingsSection>
    </div>
  )
}
