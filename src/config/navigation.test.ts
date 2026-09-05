import { describe, expect, it } from 'vitest'
import { filterNavigationByPermissions, navigationConfig } from '@/config/navigation'
import { PERMISSIONS } from '@/constants/permissions'

describe('filterNavigationByPermissions', () => {
  it('hides items the user does not have permission for', () => {
    const visible = filterNavigationByPermissions(navigationConfig, [PERMISSIONS.DASHBOARD_VIEW])

    expect(visible.some((item) => item.key === 'dashboard')).toBe(true)
    expect(visible.some((item) => item.key === 'users')).toBe(false)
  })

  it('shows an item once the required permission is granted', () => {
    const visible = filterNavigationByPermissions(navigationConfig, [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.USERS_VIEW,
    ])

    expect(visible.some((item) => item.key === 'users')).toBe(true)
  })

  it('sorts the result by the configured order', () => {
    const visible = filterNavigationByPermissions(navigationConfig, [
      PERMISSIONS.SETTINGS_VIEW,
      PERMISSIONS.DASHBOARD_VIEW,
    ])

    expect(visible.map((item) => item.key)).toEqual(['dashboard', 'settings'])
  })
})
