import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, ConfirmDialog, Input, Modal, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, branchSchema, restaurantSchema, type BranchFormValues, type RestaurantFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { Branch } from '@/modules/settings/types/settings.types'

export function SettingsRestaurantPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError, applyFormErrors } = useSettingsFeedback()
  const [branchEditor, setBranchEditor] = useState<Branch | 'new' | null>(null)
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null)

  const restaurantQuery = useQuery({
    queryKey: queryKeys.settings.restaurant,
    queryFn: settingsService.getRestaurant,
  })

  const branchesQuery = useQuery({
    queryKey: queryKeys.settings.branches,
    queryFn: settingsService.listBranches,
  })

  const restaurantForm = useForm<RestaurantFormValues>({
    resolver: settingsResolver<RestaurantFormValues>(restaurantSchema),
    values: restaurantQuery.data
      ? {
          commercialName: restaurantQuery.data.commercialName,
          legalName: restaurantQuery.data.legalName,
          taxId: restaurantQuery.data.taxId,
          phone: restaurantQuery.data.phone,
          email: restaurantQuery.data.email,
          address: restaurantQuery.data.address,
          currency: restaurantQuery.data.currency,
          currencySymbol: restaurantQuery.data.currencySymbol,
          timezone: restaurantQuery.data.timezone,
          serviceChargePercent: restaurantQuery.data.serviceChargePercent,
          applyServiceChargeToAllAccounts: restaurantQuery.data.applyServiceChargeToAllAccounts,
        }
      : undefined,
  })

  const saveRestaurant = useMutation({
    mutationFn: settingsService.updateRestaurant,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.restaurant })
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.checklist })
      showSuccess('Parámetros del restaurante guardados.')
    },
    onError: (error) => applyFormErrors(error, restaurantForm.setError, 'No se pudo guardar el restaurante.'),
  })

  const deleteBranch = useMutation({
    mutationFn: (id: string) => settingsService.deleteBranch(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.branches })
      setBranchToDelete(null)
      showSuccess('Sede eliminada.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  if (restaurantQuery.isLoading || !restaurantQuery.data) {
    return <Spinner size="md" label="Cargando restaurante" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <div className="settings-grid settings-grid--2">
        <SettingsSection title="Parámetros del Restaurante">
          <form
            className="settings-grid settings-grid--form"
            onSubmit={restaurantForm.handleSubmit((values) => {
              if (!saveRestaurant.isPending) saveRestaurant.mutate(values)
            })}
            noValidate
          >
            <Input label="Nombre Comercial" error={restaurantForm.formState.errors.commercialName?.message} {...restaurantForm.register('commercialName')} />
            <Input label="Razón Social" error={restaurantForm.formState.errors.legalName?.message} {...restaurantForm.register('legalName')} />
            <Input label="RUC / ID Fiscal" error={restaurantForm.formState.errors.taxId?.message} {...restaurantForm.register('taxId')} />
            <Input label="Teléfono" error={restaurantForm.formState.errors.phone?.message} {...restaurantForm.register('phone')} />
            <Input label="Correo" type="email" error={restaurantForm.formState.errors.email?.message} {...restaurantForm.register('email')} />
            <Input label="Dirección" error={restaurantForm.formState.errors.address?.message} {...restaurantForm.register('address')} />
            <Input label="Moneda" error={restaurantForm.formState.errors.currency?.message} {...restaurantForm.register('currency')} />
            <Input label="Símbolo" error={restaurantForm.formState.errors.currencySymbol?.message} {...restaurantForm.register('currencySymbol')} />
            <Input label="Zona Horaria" error={restaurantForm.formState.errors.timezone?.message} {...restaurantForm.register('timezone')} />
            <Input
              label="Cargo Servicio (%)"
              type="number"
              step="0.01"
              error={restaurantForm.formState.errors.serviceChargePercent?.message}
              {...restaurantForm.register('serviceChargePercent')}
            />
            <div className="settings-span-2">
              <Checkbox label="Activar cargo por servicio en todas las cuentas" {...restaurantForm.register('applyServiceChargeToAllAccounts')} />
            </div>
            <div className="settings-form-actions settings-span-2">
              <Button type="submit" loading={saveRestaurant.isPending} disabled={saveRestaurant.isPending}>
                Guardar Cambios
              </Button>
            </div>
          </form>
        </SettingsSection>

        <SettingsSection
          title={`Sedes (${branchesQuery.data?.length ?? 0})`}
          actions={
            <Button size="sm" variant="secondary" onClick={() => setBranchEditor('new')}>
              <Plus size={16} aria-hidden /> Nueva sede
            </Button>
          }
        >
          <div className="settings-stack">
            {branchesQuery.data?.map((branch) => (
              <article key={branch.id} className="settings-branch">
                <div className="settings-branch__top">
                  <div>
                    <p className="settings-branch__name">{branch.name}</p>
                    <p className="settings-branch__meta">
                      <MapPin size={12} aria-hidden /> {branch.address}
                    </p>
                  </div>
                  {branch.isPrimary ? <Badge variant="info">Principal</Badge> : null}
                </div>
                <p className="settings-branch__meta">
                  {branch.zoneCount} zonas · {branch.warehouseCount} almacenes
                </p>
                <div className="settings-row-actions">
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${branch.name}`} onClick={() => setBranchEditor(branch)}>
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="settings-icon-button--ghost settings-icon-button--danger"
                    aria-label={`Eliminar ${branch.name}`}
                    onClick={() => setBranchToDelete(branch)}
                    disabled={branch.isPrimary}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </SettingsSection>
      </div>

      <BranchModal
        open={branchEditor !== null}
        branch={branchEditor === 'new' ? null : branchEditor}
        onClose={() => setBranchEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.branches })
          setBranchEditor(null)
          showSuccess('Sede guardada.')
        }}
      />

      <ConfirmDialog
        open={branchToDelete !== null}
        title="Eliminar sede"
        description={branchToDelete ? `¿Eliminar “${branchToDelete.name}”? Esta acción no se puede deshacer.` : undefined}
        confirmLabel="Eliminar"
        destructive
        isLoading={deleteBranch.isPending}
        onCancel={() => setBranchToDelete(null)}
        onConfirm={() => {
          if (branchToDelete && !deleteBranch.isPending) deleteBranch.mutate(branchToDelete.id)
        }}
      />
    </div>
  )
}

function BranchModal({
  open,
  branch,
  onClose,
  onSaved,
}: {
  open: boolean
  branch: Branch | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<BranchFormValues>({
    resolver: settingsResolver<BranchFormValues>(branchSchema),
    values: {
      name: branch?.name ?? '',
      address: branch?.address ?? '',
      isPrimary: branch?.isPrimary ?? false,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()

  const mutation = useMutation({
    mutationFn: (values: BranchFormValues) =>
      branch ? settingsService.updateBranch(branch.id, values) : settingsService.createBranch(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar la sede.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={branch ? 'Editar sede' : 'Nueva sede'}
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
            Guardar sede
          </Button>
        </>
      }
    >
      <form className="settings-stack" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Input label="Dirección" error={form.formState.errors.address?.message} {...form.register('address')} />
        <Checkbox label="Marcar como sede principal" {...form.register('isPrimary')} />
      </form>
    </Modal>
  )
}
