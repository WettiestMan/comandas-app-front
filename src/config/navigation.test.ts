import { describe, expect, it } from 'vitest'
import { filterNavigationForUser, navigationConfig } from '@/config/navigation'
import { PERMISSIONS } from '@/constants/permissions'
import { ROLES } from '@/constants/roles'

describe('filterNavigationForUser', () => {
  it('hides items the user does not have permission for', () => {
    const visible = filterNavigationForUser(navigationConfig, [PERMISSIONS.MESAS_VER], [])

    expect(visible.some((item) => item.key === 'tables')).toBe(true)
    expect(visible.some((item) => item.key === 'inventory')).toBe(false)
  })

  it('shows an item once the required permission is granted', () => {
    const visible = filterNavigationForUser(
      navigationConfig,
      [PERMISSIONS.MESAS_VER, PERMISSIONS.INVENTARIO_VER],
      [],
    )

    expect(visible.some((item) => item.key === 'inventory')).toBe(true)
  })

  it('hides administration modules when those permissions are missing', () => {
    const visible = filterNavigationForUser(navigationConfig, [PERMISSIONS.MESAS_VER, PERMISSIONS.COMANDAS_CREAR], [ROLES.MESERO])

    expect(visible.some((item) => item.key === 'users')).toBe(false)
    expect(visible.some((item) => item.key === 'settings')).toBe(false)
  })

  it('shows administration modules when the dedicated permissions are granted', () => {
    const visible = filterNavigationForUser(
      navigationConfig,
      [PERMISSIONS.USUARIOS_ADMINISTRAR, PERMISSIONS.CONFIGURACION_ADMINISTRAR],
      [ROLES.ADMIN],
    )

    expect(visible.some((item) => item.key === 'users')).toBe(true)
    expect(visible.some((item) => item.key === 'settings')).toBe(true)
  })

  it('always shows the dashboard to any authenticated user regardless of permissions', () => {
    const visible = filterNavigationForUser(navigationConfig, [], [])

    expect(visible.some((item) => item.key === 'dashboard')).toBe(true)
  })

  it('exposes kitchen children for KDS, coordination and dispatch', () => {
    const kitchen = navigationConfig.find((item) => item.key === 'kitchen')
    expect(kitchen?.children?.map((item) => item.key)).toEqual([
      'kitchen-kds',
      'kitchen-coordination',
      'kitchen-dispatch',
    ])

    const visible = filterNavigationForUser(navigationConfig, [PERMISSIONS.KDS_VER], [])
    const kitchenNav = visible.find((item) => item.key === 'kitchen')
    expect(kitchenNav?.children).toHaveLength(3)
  })

  it('sorts the result by the configured order', () => {
    const visible = filterNavigationForUser(navigationConfig, Object.values(PERMISSIONS), [ROLES.ADMIN])

    expect(visible[0]?.key).toBe('dashboard')
    expect(visible[visible.length - 1]?.key).toBe('settings')
  })
})
