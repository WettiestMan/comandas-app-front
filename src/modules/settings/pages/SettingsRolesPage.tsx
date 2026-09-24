import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, ConfirmDialog, Input, Modal, Spinner, Textarea } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { groupPermissions } from '@/modules/settings/data/access.catalog'
import { settingsResolver, staffRoleSchema, type StaffRoleFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { StaffPermission, StaffRole } from '@/modules/settings/types/settings.types'

export function SettingsRolesPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [editor, setEditor] = useState<StaffRole | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<StaffRole | null>(null)

  const rolesQuery = useQuery({
    queryKey: queryKeys.settings.roles,
    queryFn: settingsService.listRoles,
  })

  const permissionsQuery = useQuery({
    queryKey: queryKeys.settings.permissions,
    queryFn: settingsService.listPermissions,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteRole(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.roles })
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.permissions })
      setToDelete(null)
      showSuccess('Rol eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const roles = rolesQuery.data ?? []
  const permissions = permissionsQuery.data ?? []

  if (rolesQuery.isLoading || permissionsQuery.isLoading) {
    return <Spinner size="md" label="Cargando roles" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Roles"
        description="Cada rol es un paquete de permisos. Los roles del sistema no se pueden eliminar."
        actions={
          <Button size="sm" onClick={() => setEditor('new')}>
            <Plus size={16} /> Nuevo rol
          </Button>
        }
      >
        <div className="settings-role-grid">
          {roles.map((role) => (
            <article key={role.id} className="settings-role-card">
              <header className="settings-role-card__header">
                <div>
                  <h4>{role.name}</h4>
                  <span className="settings-reason-row__code">{role.code}</span>
                </div>
                <div className="settings-row-actions">
                  {role.isSystem ? <Badge variant="warning">Sistema</Badge> : null}
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${role.name}`} onClick={() => setEditor(role)}>
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="settings-icon-button--ghost settings-icon-button--danger"
                    aria-label={`Eliminar ${role.name}`}
                    disabled={role.isSystem || role.userCount > 0}
                    onClick={() => setToDelete(role)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </header>
              <p className="settings-card__description">{role.description || 'Sin descripción.'}</p>
              <p className="settings-role-card__meta">
                {role.permissionIds.length} permiso(s) · {role.userCount} usuario(s)
              </p>
            </article>
          ))}
        </div>
      </SettingsSection>

      <RoleModal
        open={editor !== null}
        role={editor === 'new' ? null : editor}
        permissions={permissions}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.roles })
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.permissions })
          setEditor(null)
          showSuccess('Rol guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar rol"
        description={toDelete ? `¿Eliminar el rol “${toDelete.name}”?` : undefined}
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

function RoleModal({
  open,
  role,
  permissions,
  onClose,
  onSaved,
}: {
  open: boolean
  role: StaffRole | null
  permissions: StaffPermission[]
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<StaffRoleFormValues>({
    resolver: settingsResolver<StaffRoleFormValues>(staffRoleSchema),
    values: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissionIds: role?.permissionIds ?? [],
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const permissionIds = form.watch('permissionIds')
  const groups = groupPermissions(permissions)

  const mutation = useMutation({
    mutationFn: (values: StaffRoleFormValues) =>
      role ? settingsService.updateRole(role.id, values) : settingsService.createRole(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el rol.'),
  })

  function togglePermission(id: string) {
    const next = permissionIds.includes(id) ? permissionIds.filter((item) => item !== id) : [...permissionIds, id]
    form.setValue('permissionIds', next, { shouldDirty: true, shouldValidate: true })
  }

  function toggleGroup(items: StaffPermission[]) {
    const ids = items.map((item) => item.id)
    const allSelected = ids.every((id) => permissionIds.includes(id))
    const next = allSelected
      ? permissionIds.filter((id) => !ids.includes(id))
      : [...new Set([...permissionIds, ...ids])]
    form.setValue('permissionIds', next, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={role ? `Permisos de ${role.name}` : 'Nuevo rol'}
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
            Guardar rol
          </Button>
        </>
      }
    >
      <form className="settings-stack" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Textarea label="Descripción" rows={2} {...form.register('description')} />
        {form.formState.errors.permissionIds?.message ? (
          <p className="ds-input__error">{form.formState.errors.permissionIds.message}</p>
        ) : null}
        {groups.map((group) => {
          const allSelected = group.items.every((item) => permissionIds.includes(item.id))
          return (
            <section key={group.group} className="settings-permission-group">
              <header className="settings-permission-group__header">
                <h4>{group.group}</h4>
                <button type="button" className="settings-icon-button" onClick={() => toggleGroup(group.items)}>
                  {allSelected ? 'Quitar grupo' : 'Marcar grupo'}
                </button>
              </header>
              <div className="settings-permission-list">
                {group.items.map((permission) => (
                  <Checkbox
                    key={permission.id}
                    label={`${permission.name} (${permission.slug})`}
                    checked={permissionIds.includes(permission.id)}
                    onChange={() => togglePermission(permission.id)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </form>
    </Modal>
  )
}
