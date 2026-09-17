import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, ConfirmDialog, Input, Modal, SearchInput, Spinner, Switch, Table } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsPager } from '@/modules/settings/components/SettingsPager'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, staffUserSchema, type StaffUserFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { StaffRole, StaffUser } from '@/modules/settings/types/settings.types'

export function SettingsUsersPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<StaffUser | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<StaffUser | null>(null)

  const usersQuery = useQuery({
    queryKey: [...queryKeys.settings.users, search, page],
    queryFn: () => settingsService.listUsers({ search, page, pageSize: 10, sortBy: 'name' }),
  })

  const rolesQuery = useQuery({
    queryKey: queryKeys.settings.roles,
    queryFn: settingsService.listRoles,
  })

  const toggleMutation = useMutation({
    mutationFn: (user: StaffUser) =>
      settingsService.updateUser(user.id, {
        name: user.name,
        email: user.email,
        isActive: !user.isActive,
        roleIds: user.roleIds,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.users })
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteUser(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.users })
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.roles })
      setToDelete(null)
      showSuccess('Usuario eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  if (usersQuery.isLoading || rolesQuery.isLoading) {
    return <Spinner size="md" label="Cargando usuarios" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Usuarios del sistema"
        description="Alta, roles y activación del personal. La contraseña solo se pide al crear o si quieres cambiarla."
        actions={
          <Button size="sm" onClick={() => setEditor('new')}>
            <Plus size={16} /> Nuevo usuario
          </Button>
        }
      >
        <div className="settings-toolbar">
          <SearchInput
            label=""
            aria-label="Buscar usuario"
            placeholder="Buscar nombre o correo"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <Table
          columns={[
            { key: 'name', header: 'Nombre', render: (row) => <strong>{row.name}</strong> },
            { key: 'email', header: 'Correo', render: (row) => row.email },
            {
              key: 'roles',
              header: 'Roles',
              render: (row) => (
                <div className="settings-role-badges">
                  {row.roles.map((role) => (
                    <Badge key={role.id}>{role.name}</Badge>
                  ))}
                </div>
              ),
            },
            {
              key: 'active',
              header: 'Activo',
              render: (row) => (
                <div onClick={(event) => event.stopPropagation()}>
                  <Switch
                    hideLabel
                    label={`Activar ${row.name}`}
                    checked={row.isActive}
                    disabled={toggleMutation.isPending}
                    onChange={() => toggleMutation.mutate(row)}
                  />
                </div>
              ),
            },
            {
              key: 'actions',
              header: '',
              render: (row) => (
                <div className="settings-row-actions" onClick={(event) => event.stopPropagation()}>
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${row.name}`} onClick={() => setEditor(row)}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${row.name}`} onClick={() => setToDelete(row)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ]}
          data={usersQuery.data?.items ?? []}
          getRowId={(row) => row.id}
          emptyTitle="Sin usuarios"
          emptyDescription="Registra el primer usuario del restaurante."
          onRowClick={(row) => setEditor(row)}
        />
        <SettingsPager
          page={usersQuery.data?.page ?? 1}
          totalPages={usersQuery.data?.totalPages ?? 1}
          total={usersQuery.data?.total ?? 0}
          onPageChange={setPage}
        />
      </SettingsSection>

      <UserModal
        open={editor !== null}
        user={editor === 'new' ? null : editor}
        roles={rolesQuery.data ?? []}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.users })
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.roles })
          setEditor(null)
          showSuccess('Usuario guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar usuario"
        description={toDelete ? `¿Eliminar a “${toDelete.name}”?` : undefined}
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

function UserModal({
  open,
  user,
  roles,
  onClose,
  onSaved,
}: {
  open: boolean
  user: StaffUser | null
  roles: StaffRole[]
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<StaffUserFormValues>({
    resolver: settingsResolver<StaffUserFormValues>(staffUserSchema),
    values: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      password: '',
      isActive: user?.isActive ?? true,
      roleIds: user?.roleIds ?? [],
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const roleIds = form.watch('roleIds')

  const mutation = useMutation({
    mutationFn: (values: StaffUserFormValues) => {
      if (!user && values.password.length < 8) {
        form.setError('password', { type: 'manual', message: 'La contraseña debe tener al menos 8 caracteres.' })
        return Promise.reject(new Error('La contraseña debe tener al menos 8 caracteres.'))
      }
      const payload = {
        name: values.name,
        email: values.email,
        password: values.password.trim() || undefined,
        isActive: values.isActive,
        roleIds: values.roleIds,
      }
      return user ? settingsService.updateUser(user.id, payload) : settingsService.createUser(payload)
    },
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el usuario.'),
  })

  function toggleRole(id: string) {
    const next = roleIds.includes(id) ? roleIds.filter((item) => item !== id) : [...roleIds, id]
    form.setValue('roleIds', next, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? `Editar ${user.name}` : 'Nuevo usuario'}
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
            Guardar usuario
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Input label="Correo" type="email" error={form.formState.errors.email?.message} {...form.register('email')} />
        <Input
          label={user ? 'Nueva contraseña' : 'Contraseña'}
          type="password"
          hint={user ? 'Déjala vacía para no cambiarla.' : 'Mínimo 8 caracteres.'}
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <Switch label="Usuario activo" checked={form.watch('isActive')} onChange={(checked) => form.setValue('isActive', checked)} />
        <div className="settings-span-2">
          <p className="settings-card__description">Roles</p>
          {form.formState.errors.roleIds?.message ? (
            <p className="ds-input__error">{form.formState.errors.roleIds.message}</p>
          ) : null}
          <div className="settings-permission-list">
            {roles.map((role) => (
              <Checkbox
                key={role.id}
                label={`${role.name} (${role.code})`}
                checked={roleIds.includes(role.id)}
                onChange={() => toggleRole(role.id)}
              />
            ))}
          </div>
        </div>
      </form>
    </Modal>
  )
}
