import { useForm } from 'react-hook-form'
import { Button, Input, Modal } from '@/design-system'
import { createAccountSchema, tablesResolver, type CreateAccountFormValues } from '@/modules/tables/schemas/tables.schemas'

interface CreateAccountModalProps {
  open: boolean
  loading?: boolean
  onClose: () => void
  onSubmit: (values: CreateAccountFormValues) => Promise<void>
}

export function CreateAccountModal({ open, loading, onClose, onSubmit }: CreateAccountModalProps) {
  const form = useForm<CreateAccountFormValues>({
    resolver: tablesResolver(createAccountSchema),
    defaultValues: { name: '', dinerCount: 1 },
  })

  function discardAndClose() {
    form.reset({ name: '', dinerCount: 1 })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={discardAndClose}
      title="Nueva cuenta"
      description="Se usará para agrupar consumos de esta mesa. Luego puedes mover productos."
      footer={
        <>
          <Button variant="secondary" onClick={discardAndClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            loading={loading}
            onClick={form.handleSubmit(async (values) => {
              await onSubmit(values)
              form.reset({ name: '', dinerCount: 1 })
            })}
          >
            Crear cuenta
          </Button>
        </>
      }
    >
      <form className="auth-form" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" placeholder="Ej. Pareja ventana" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Input
          label="Cantidad de personas"
          type="number"
          min={1}
          error={form.formState.errors.dinerCount?.message}
          {...form.register('dinerCount')}
        />
      </form>
    </Modal>
  )
}
