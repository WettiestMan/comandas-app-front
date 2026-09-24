import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Banknote, CreditCard, Plus, Smartphone, Trash2 } from 'lucide-react'
import { Button, Checkbox, ConfirmDialog, Input, Modal, Spinner, Switch } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, paymentMethodSchema, taxSchema, type PaymentMethodFormValues, type TaxFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { PaymentMethod } from '@/modules/settings/types/settings.types'

function methodIcon(method: PaymentMethod) {
  const haystack = `${method.name} ${method.code}`.toLowerCase()
  if (haystack.includes('efectivo') || haystack.includes('cash') || haystack.includes('caja')) return Banknote
  if (haystack.includes('yape') || haystack.includes('plin')) return Smartphone
  return CreditCard
}

export function SettingsPaymentsPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError, applyFormErrors } = useSettingsFeedback()
  const [editor, setEditor] = useState<PaymentMethod | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<PaymentMethod | null>(null)

  const methodsQuery = useQuery({
    queryKey: queryKeys.settings.paymentMethods,
    queryFn: settingsService.listPaymentMethods,
  })

  const taxesQuery = useQuery({
    queryKey: queryKeys.settings.taxes,
    queryFn: settingsService.getTaxes,
  })

  const taxForm = useForm<TaxFormValues>({
    resolver: settingsResolver<TaxFormValues>(taxSchema),
    values: taxesQuery.data,
  })

  const saveTaxes = useMutation({
    mutationFn: settingsService.updateTaxes,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.taxes })
      showSuccess('Impuestos actualizados.')
    },
    onError: (error) => applyFormErrors(error, taxForm.setError, 'No se pudieron guardar los impuestos.'),
  })

  const toggleMutation = useMutation({
    mutationFn: (method: PaymentMethod) =>
      settingsService.updatePaymentMethod(method.id, { ...method, isActive: !method.isActive }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.paymentMethods })
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deletePaymentMethod(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.paymentMethods })
      setToDelete(null)
      showSuccess('Método de pago eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  if (methodsQuery.isLoading || taxesQuery.isLoading) {
    return <Spinner size="md" label="Cargando pagos e impuestos" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <div className="settings-grid settings-grid--2">
        <SettingsSection
          title="Métodos de Pago"
          description="Opciones habilitadas para cobrar facturas y mesas."
          actions={
            <Button size="sm" onClick={() => setEditor('new')}>
              <Plus size={16} /> Agregar Nuevo
            </Button>
          }
        >
          {methodsQuery.data?.map((method) => {
            const Icon = methodIcon(method)
            return (
              <div key={method.id} className="settings-payment-row">
                <div className="settings-payment-row__info">
                  <strong>
                    <Icon size={16} aria-hidden /> {method.name}
                  </strong>
                  <span className="settings-muted">{method.description}</span>
                </div>
                <div className="settings-row-actions">
                  <Switch
                    hideLabel
                    label={`Activar ${method.name}`}
                    checked={method.isActive}
                    disabled={toggleMutation.isPending}
                    onChange={() => toggleMutation.mutate(method)}
                  />
                  <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${method.name}`} onClick={() => setToDelete(method)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            )
          })}
        </SettingsSection>

        <SettingsSection title="Impuestos" description="IGV y preferencias de facturación. El tab “Pagos & Impuestos” no mostraba el bloque fiscal; se asume IGV 18% editable.">
          <form
            className="settings-stack"
            onSubmit={taxForm.handleSubmit((values) => {
              if (!saveTaxes.isPending) saveTaxes.mutate(values)
            })}
          >
            <Input label="IGV (%)" type="number" step="0.01" error={taxForm.formState.errors.igvPercent?.message} {...taxForm.register('igvPercent')} />
            <Input label="Prefijo de comprobante" error={taxForm.formState.errors.invoicePrefix?.message} {...taxForm.register('invoicePrefix')} />
            <Switch
              label="Precios del menú incluyen IGV"
              checked={taxForm.watch('includeTaxInPrices')}
              onChange={(checked) => taxForm.setValue('includeTaxInPrices', checked, { shouldDirty: true })}
            />
            <div className="settings-form-actions">
              <Button type="submit" loading={saveTaxes.isPending} disabled={saveTaxes.isPending}>
                Guardar impuestos
              </Button>
            </div>
          </form>
        </SettingsSection>
      </div>

      <PaymentMethodModal
        open={editor !== null}
        method={editor === 'new' ? null : editor}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.paymentMethods })
          setEditor(null)
          showSuccess('Método de pago guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar método de pago"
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

function PaymentMethodModal({
  open,
  method,
  onClose,
  onSaved,
}: {
  open: boolean
  method: PaymentMethod | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<PaymentMethodFormValues>({
    resolver: settingsResolver<PaymentMethodFormValues>(paymentMethodSchema),
    values: {
      code: method?.code ?? '',
      name: method?.name ?? '',
      description: method?.description ?? '',
      requiresReference: method?.requiresReference ?? false,
      allowsChange: method?.allowsChange ?? false,
      isActive: method?.isActive ?? true,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const mutation = useMutation({
    mutationFn: (values: PaymentMethodFormValues) =>
      method ? settingsService.updatePaymentMethod(method.id, values) : settingsService.createPaymentMethod(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el método.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agregar Método de Pago"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button>
          <Button onClick={form.handleSubmit((values) => !mutation.isPending && mutation.mutate(values))} loading={mutation.isPending} disabled={mutation.isPending}>
            Guardar Método
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input
          label="Código"
          hint={method ? 'Asignado automáticamente al crear el método.' : 'Se genera al guardar (PAG-001, PAG-002, …).'}
          disabled
          readOnly
          value={method?.code || 'Se asignará al guardar'}
        />
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <div className="settings-span-2">
          <Input label="Descripción" {...form.register('description')} />
        </div>
        <Checkbox label="Requiere Referencia" {...form.register('requiresReference')} />
        <Checkbox label="Permite Vuelto" {...form.register('allowsChange')} />
      </form>
    </Modal>
  )
}
