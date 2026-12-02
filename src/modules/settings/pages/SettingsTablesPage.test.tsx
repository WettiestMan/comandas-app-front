import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsTablesPage } from '@/modules/settings/pages/SettingsTablesPage'
import { resetSettingsMocks } from '@/modules/settings/services/settings.mocks'

vi.mock('@/modules/settings/services/settings.service', async () => {
  const { settingsMockRepository } = await import('@/modules/settings/services/settings.mocks')
  return { settingsService: settingsMockRepository }
})

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <SettingsTablesPage />
    </QueryClientProvider>,
  )
}

describe('SettingsTablesPage', () => {
  beforeEach(() => {
    resetSettingsMocks()
  })

  it(
    'lists seed tables and creates a new one',
    async () => {
      const user = userEvent.setup()
      renderPage()

      expect(await screen.findByRole('heading', { name: 'Ambientes / zonas' })).toBeInTheDocument()
      expect(await screen.findByRole('button', { name: 'Editar Salón Principal' })).toBeInTheDocument()
      expect(await screen.findByRole('heading', { name: 'Mesas del salón' })).toBeInTheDocument()
      expect(await screen.findByText('M-01')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Nueva mesa' }))

      const dialog = await screen.findByRole('dialog', { name: 'Nueva mesa' })
      const nameInput = within(dialog).getByLabelText('Nombre')
      await user.clear(nameInput)
      await user.type(nameInput, 'M-99')
      await user.click(within(dialog).getByRole('button', { name: 'Guardar mesa' }))

      expect(await screen.findByText('Mesa guardada.')).toBeInTheDocument()
      expect(await screen.findByText('M-99')).toBeInTheDocument()
    },
    15_000,
  )

  it('creates a salon zone', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Nuevo ambiente' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo ambiente' })
    await user.type(within(dialog).getByLabelText('Nombre'), 'Patio')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar ambiente' }))

    expect(await screen.findByText('Ambiente guardado.')).toBeInTheDocument()
    expect(await screen.findByText('Patio')).toBeInTheDocument()
  }, 15_000)

  it('toggles a table out of service', async () => {
    const user = userEvent.setup()
    renderPage()

    const toggle = await screen.findByRole('switch', { name: 'Activar M-01' })
    expect(toggle).toBeChecked()
    await user.click(toggle)

    await waitFor(() => {
      expect(screen.getByText(/quedó fuera de servicio/)).toBeInTheDocument()
    })
  })
})
