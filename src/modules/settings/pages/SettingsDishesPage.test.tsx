import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsDishesPage } from '@/modules/settings/pages/SettingsDishesPage'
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
      <SettingsDishesPage />
    </QueryClientProvider>,
  )
}

describe('SettingsDishesPage recipe editor', () => {
  beforeEach(() => {
    resetSettingsMocks()
  })

  it(
    'loads existing recipe items when editing a dish',
    async () => {
      const user = userEvent.setup()
      renderPage()

      expect(await screen.findByText('Ceviche Clásico de Corvina')).toBeInTheDocument()
      expect(screen.getAllByText('✓ 3 insumo(s)').length).toBeGreaterThan(0)

      await user.click(screen.getByRole('button', { name: 'Editar Ceviche Clásico de Corvina' }))

      const dialog = await screen.findByRole('dialog', { name: /Editar Ceviche Clásico de Corvina/ })
      await waitFor(() => {
        expect(within(dialog).getByRole('combobox', { name: 'Insumo' })).toHaveDisplayValue(/Filete de Corvina Fresca/)
      })
      expect(within(dialog).getByRole('button', { name: 'Agregar insumo' })).toBeEnabled()
    },
    15_000,
  )
})
