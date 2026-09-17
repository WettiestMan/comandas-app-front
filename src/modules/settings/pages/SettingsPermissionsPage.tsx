import { useQuery } from '@tanstack/react-query'
import { Badge, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { groupPermissions } from '@/modules/settings/data/access.catalog'
import { settingsService } from '@/modules/settings/services/settings.service'

export function SettingsPermissionsPage() {
  const permissionsQuery = useQuery({
    queryKey: queryKeys.settings.permissions,
    queryFn: settingsService.listPermissions,
  })

  const rolesQuery = useQuery({
    queryKey: queryKeys.settings.roles,
    queryFn: settingsService.listRoles,
  })

  if (permissionsQuery.isLoading || rolesQuery.isLoading) {
    return <Spinner size="md" label="Cargando permisos" />
  }

  const permissions = permissionsQuery.data ?? []
  const roles = rolesQuery.data ?? []
  const groups = groupPermissions(permissions)

  return (
    <div className="settings-stack">
      <SettingsSection
        title="Catálogo de permisos"
        description=""
      >
        {groups.map((group) => (
          <section key={group.group} className="settings-permission-group">
            <header className="settings-permission-group__header">
              <h4>{group.group}</h4>
              <span className="settings-role-card__meta">{group.items.length} permiso(s)</span>
            </header>
            <ul className="settings-permission-catalog">
              {group.items.map((permission) => {
                const assigned = roles.filter((role) => permission.roleIds.includes(role.id))
                return (
                  <li key={permission.id} className="settings-permission-catalog__row">
                    <div>
                      <strong>{permission.name}</strong>
                      <span className="settings-reason-row__code">{permission.slug}</span>
                    </div>
                    <div className="settings-role-badges">
                      {assigned.length === 0 ? (
                        <span className="settings-card__description">Sin roles</span>
                      ) : (
                        assigned.map((role) => (
                          <Badge key={role.id}>{role.name}</Badge>
                        ))
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </SettingsSection>
    </div>
  )
}
