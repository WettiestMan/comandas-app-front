import type { PropsWithChildren } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authService } from '@/modules/auth/services/auth.service'
import { useSessionBootstrap } from '@/app/useSessionBootstrap'
import { useAuthStore } from '@/store/auth.store'

vi.mock('@/modules/auth/services/auth.service', () => ({
  authService: {
    me: vi.fn(),
    refreshToken: vi.fn(),
  },
}))

const session = {
  user: { id: 1, name: 'Admin', email: 'admin@resto.com' },
  roles: [{ id: 1, code: 'ADMIN' as const, name: 'Administrador' }],
  permissions: ['mesas.ver' as const],
  restaurant: null,
  branch: null,
  defaultRoute: '/dashboard',
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useSessionBootstrap', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    useAuthStore.getState().clearSession()
    useAuthStore.setState({ isBootstrapping: true })
    vi.clearAllMocks()
  })

  it('refreshes the session cookie when no access token exists', async () => {
    vi.mocked(authService.refreshToken).mockRejectedValue(new Error('No refresh cookie'))

    renderHook(() => useSessionBootstrap(), { wrapper: createWrapper() })

    await waitFor(() => expect(useAuthStore.getState().isBootstrapping).toBe(false))

    expect(authService.refreshToken).toHaveBeenCalledOnce()
    expect(authService.me).not.toHaveBeenCalled()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('restores a session from the refresh cookie before finishing bootstrap', async () => {
    vi.mocked(authService.refreshToken).mockResolvedValue({ session, token: 'refreshed-token' })

    renderHook(() => useSessionBootstrap(), { wrapper: createWrapper() })

    await waitFor(() => expect(useAuthStore.getState().isBootstrapping).toBe(false))

    expect(authService.refreshToken).toHaveBeenCalledOnce()
    expect(authService.me).not.toHaveBeenCalled()
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(sessionStorage.getItem(STORAGE_KEYS.accessToken)).toBe('refreshed-token')
  })

  it('validates an existing access token with /auth/me', async () => {
    sessionStorage.setItem(STORAGE_KEYS.accessToken, 'existing-token')
    vi.mocked(authService.me).mockResolvedValue(session)

    renderHook(() => useSessionBootstrap(), { wrapper: createWrapper() })

    await waitFor(() => expect(useAuthStore.getState().isBootstrapping).toBe(false))

    expect(authService.me).toHaveBeenCalledOnce()
    expect(authService.refreshToken).not.toHaveBeenCalled()
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })

  it('clears an invalid access token when /auth/me fails', async () => {
    sessionStorage.setItem(STORAGE_KEYS.accessToken, 'invalid-token')
    vi.mocked(authService.me).mockRejectedValue(new Error('Session expired'))

    renderHook(() => useSessionBootstrap(), { wrapper: createWrapper() })

    await waitFor(() => expect(useAuthStore.getState().isBootstrapping).toBe(false))

    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(sessionStorage.getItem(STORAGE_KEYS.accessToken)).toBeNull()
  })
})