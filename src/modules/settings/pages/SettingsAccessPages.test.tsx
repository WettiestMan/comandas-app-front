import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsRolesPage } from '@/modules/settings/pages/SettingsRolesPage'
import { SettingsUsersPage } from '@/modules/settings/pages/SettingsUsersPage'
import { resetSettingsMocks } from '@/modules/settings/services/settings.mocks'

vi.mock('@/modules/settings/services/settings.service', async () => {
  const { settingsMockRepository } = await import('@/modules/settings/services/settings.mocks')
  return { settingsService: settingsMockRepository }
})

function renderUsers() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <SettingsUsersPage />
    </QueryClientProvider>,
  )
}

function renderRoles() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <SettingsRolesPage />
    </QueryClientProvider>,
  )
}

describe('settings access screens', () => {
  beforeEach(() => {
    resetSettingsMocks()
  })

  it('lists seeded users and creates one', async () => {
    const user = userEvent.setup()
    renderUsers()

    expect(await screen.findByText('Administrador Sistema')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))

    const dialog = await screen.findByRole('dialog', { name: 'Nuevo usuario' })
    await user.type(within(dialog).getByLabelText('Nombre'), 'Lucia Mesa')
    await user.type(within(dialog).getByLabelText('Correo'), 'lucia@restaurante.com')
    await user.type(within(dialog).getByLabelText(/Contraseña/), 'password1')
    await user.click(within(dialog).getByLabelText(/Mesero \(MESERO\)/))
    await user.click(within(dialog).getByRole('button', { name: 'Guardar usuario' }))

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument()
    })
    expect(await screen.findByText('Lucia Mesa')).toBeInTheDocument()
  }, 15_000)

  it('opens a system role to assign permissions', async () => {
    const user = userEvent.setup()
    renderRoles()

    expect(await screen.findByRole('heading', { name: 'Roles' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Editar Administrador' }))

    const dialog = await screen.findByRole('dialog', { name: 'Permisos de Administrador' })
    expect(within(dialog).getByRole('checkbox', { name: /Ver Mesas/ })).toBeChecked()
    expect(within(dialog).getByRole('checkbox', { name: /Administrar Usuarios y Roles/ })).toBeChecked()
  }, 15_000)
})
