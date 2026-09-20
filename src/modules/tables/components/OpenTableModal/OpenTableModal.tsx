import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Button, Input, Modal, Select, Textarea } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SERVICE_MODE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { ServiceMode } from '@/modules/kitchen/types/kitchen.types'
import { settingsService } from '@/modules/settings/services/settings.service'
import { openTableSchema, tablesResolver, type OpenTableFormValues } from '@/modules/tables/schemas/tables.schemas'
import type { FloorWaiter, Table } from '@/modules/tables/types'
import { getValidationErrors } from '@/utils/errorHandler'
import '@/styles/kitchen.css'

interface OpenTableModalProps {
  table: Table | null
  waiters: FloorWaiter[]
  currentWaiter?: FloorWaiter
  open: boolean
  loading?: boolean
  onClose: () => void
  onSubmit: (values: OpenTableFormValues & { waiterName: string }) => Promise<void>
}

export function OpenTableModal({
  table,
  waiters,
  currentWaiter,
  open,
  loading,
  onClose,
  onSubmit,
}: OpenTableModalProps) {
  const generalQuery = useQuery({
    queryKey: queryKeys.settings.general,
    queryFn: settingsService.getGeneral,
    enabled: open,
  })
  const defaultMode = (generalQuery.data?.defaultServiceMode ?? 'COORDINATED') as ServiceMode
  const canChangeMode = generalQuery.data?.allowChangeServiceModeOnOpen ?? true
  const options = [
    ...(currentWaiter && !waiters.some((waiter) => waiter.id === currentWaiter.id) ? [currentWaiter] : []),
    ...waiters,
  ]
  const form = useForm<OpenTableFormValues>({
    resolver: tablesResolver(openTableSchema),
    values: {
      dinerCount: 1,
      waiterId: currentWaiter?.id ?? waiters[0]?.id ?? '',
      serviceMode: defaultMode,
      notes: '',
    },
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={table ? `Abrir ${table.code}` : 'Abrir mesa'}
      description={table ? `Capacidad ${table.capacity} personas.` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            loading={loading}
            onClick={form.handleSubmit(async (values) => {
              const waiter = options.find((item) => item.id === values.waiterId)
              try {
                await onSubmit({ ...values, waiterName: waiter?.name ?? currentWaiter?.name ?? 'Mesero' })
              } catch (error) {
                const fields = getValidationErrors(error)
                for (const [name, message] of Object.entries(fields)) {
                  form.setError(name as keyof OpenTableFormValues, { type: 'server', message })
                }
                throw error
              }
            })}
          >
            Abrir mesa
          </Button>
        </>
      }
    >
      <form className="auth-form" onSubmit={(event) => event.preventDefault()}>
        <Input label="Mesa" value={table?.code ?? ''} readOnly />
        <Input label="Capacidad" value={table ? String(table.capacity) : ''} readOnly />
        <Input
          label="Cantidad de comensales"
          type="number"
          min={1}
          max={table?.capacity}
          error={form.formState.errors.dinerCount?.message}
          {...form.register('dinerCount')}
        />
        <Select
          label="Mesero responsable"
          options={options.map((waiter) => ({ value: waiter.id, label: waiter.name }))}
          error={form.formState.errors.waiterId?.message}
          {...form.register('waiterId')}
        />
        <fieldset className="kitchen-service-mode" disabled={!canChangeMode}>
          <legend className="ds-input__label">Forma de servicio</legend>
          {(Object.keys(SERVICE_MODE_LABELS) as ServiceMode[]).map((mode) => (
            <label key={mode}>
              <input type="radio" value={mode} checked={form.watch('serviceMode') === mode} onChange={() => form.setValue('serviceMode', mode)} />
              {mode === 'AS_READY' ? 'Salida individual' : 'Salida coordinada'}
              <small> {mode === 'AS_READY' ? 'Cada cantidad preparada se puede entregar.' : 'Se libera el grupo (entrada, fondo, postre o bebida) cuando corresponda.'}</small>
            </label>
          ))}
        </fieldset>
        <Textarea label="Notas iniciales" rows={3} {...form.register('notes')} />
      </form>
    </Modal>
  )
}
