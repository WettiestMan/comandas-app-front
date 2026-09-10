import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFieldArray, useForm } from 'react-hook-form'
import { Button, Input, Spinner, Switch } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, scheduleSchema, type ScheduleFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'

export function SettingsSchedulePage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, applyFormErrors } = useSettingsFeedback()

  const scheduleQuery = useQuery({
    queryKey: queryKeys.settings.schedule,
    queryFn: settingsService.getSchedule,
  })

  const form = useForm<ScheduleFormValues>({
    resolver: settingsResolver<ScheduleFormValues>(scheduleSchema),
    values: scheduleQuery.data,
  })

  const { fields } = useFieldArray({ control: form.control, name: 'days' })

  const saveMutation = useMutation({
    mutationFn: settingsService.updateSchedule,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.schedule })
      showSuccess('Horario de atención guardado.')
    },
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el horario.'),
  })

  if (scheduleQuery.isLoading || !scheduleQuery.data) {
    return <Spinner size="md" label="Cargando horario" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Horario de atención"
        description="Esta pestaña aparecía en el diseño sin captura de contenido. Se asume un horario semanal por día, editable y persistido en sesión."
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            if (!saveMutation.isPending) saveMutation.mutate(values)
          })}
        >
          {fields.map((field, index) => {
            const isOpen = form.watch(`days.${index}.isOpen`)
            return (
              <div key={field.id} className="settings-schedule-row">
                <Switch
                  label={field.label}
                  checked={isOpen}
                  onChange={(checked) => form.setValue(`days.${index}.isOpen`, checked, { shouldDirty: true })}
                />
                <div className="settings-schedule-row__times">
                  <Input label="Apertura" type="time" disabled={!isOpen} {...form.register(`days.${index}.openTime`)} />
                  <Input label="Cierre" type="time" disabled={!isOpen} {...form.register(`days.${index}.closeTime`)} />
                </div>
              </div>
            )
          })}
          <div className="settings-form-actions">
            <Button type="submit" loading={saveMutation.isPending} disabled={saveMutation.isPending}>
              Guardar horario
            </Button>
          </div>
        </form>
      </SettingsSection>
    </div>
  )
}
