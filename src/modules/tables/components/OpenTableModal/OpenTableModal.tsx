import { useForm } from 'react-hook-form'
import { Button, Input, Modal, Select, Textarea } from '@/design-system'
import { openTableSchema, tablesResolver, type OpenTableFormValues } from '@/modules/tables/schemas/tables.schemas'
import type { FloorWaiter, Table } from '@/modules/tables/types'
import { getValidationErrors } from '@/utils/errorHandler'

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
  const options = [
    ...(currentWaiter && !waiters.some((waiter) => waiter.id === currentWaiter.id) ? [currentWaiter] : []),
    ...waiters,
  ]
  const form = useForm<OpenTableFormValues>({
    resolver: tablesResolver(openTableSchema),
    values: {
      dinerCount: 1,
      waiterId: currentWaiter?.id ?? waiters[0]?.id ?? '',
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
        <Textarea label="Notas iniciales" rows={3} {...form.register('notes')} />
      </form>
    </Modal>
  )
}
