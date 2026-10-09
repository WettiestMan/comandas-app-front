import { AxiosHeaders } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import { authService } from '@/modules/auth/services/auth.service'

vi.mock('@/services/api/httpClient', () => ({
  httpClient: {
    post: vi.fn(),
  },
}))

const refreshResponse = {
  data: {
    success: true as const,
    data: {
      user: { id: 1, name: 'Admin', email: 'admin@example.com' },
      roles: [{ id: 1, code: 'ADMIN' as const, name: 'Administrator' }],
      permissions: ['mesas.ver' as const],
      restaurant: null,
      branch: null,
      default_route: '/dashboard',
      token: 'refreshed-access-token',
      token_type: 'Bearer',
      expires_in: 3600,
    },
  },
  status: 200,
  statusText: 'OK',
  headers: {},
  config: { headers: new AxiosHeaders() },
}

describe('authService.refreshToken', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('shares one refresh request across concurrent callers', async () => {
    vi.mocked(httpClient.post).mockResolvedValue(refreshResponse)

    const firstRefresh = authService.refreshToken()
    const secondRefresh = authService.refreshToken()

    expect(firstRefresh).toBe(secondRefresh)
    expect(httpClient.post).toHaveBeenCalledOnce()
    expect(httpClient.post).toHaveBeenCalledWith(
      API_ENDPOINTS.auth.refreshToken,
      undefined,
      { withCredentials: true },
    )

    await expect(firstRefresh).resolves.toMatchObject({
      token: 'refreshed-access-token',
      session: { user: { email: 'admin@example.com' } },
    })
  })

  it('allows a new refresh after the previous request fails', async () => {
    vi.mocked(httpClient.post)
      .mockRejectedValueOnce(new Error('Refresh failed'))
      .mockResolvedValueOnce(refreshResponse)

    await expect(authService.refreshToken()).rejects.toThrow('Refresh failed')
    await expect(authService.refreshToken()).resolves.toMatchObject({
      token: 'refreshed-access-token',
    })

    expect(httpClient.post).toHaveBeenCalledTimes(2)
  })

  it('ignores an in-flight refresh after logout invalidates it', async () => {
    let resolveRefresh: ((response: typeof refreshResponse) => void) | undefined
    vi.mocked(httpClient.post).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRefresh = resolve
      }),
    )

    const pendingRefresh = authService.refreshToken()
    authService.invalidatePendingRefresh()
    resolveRefresh?.(refreshResponse)

    await expect(pendingRefresh).rejects.toThrow('Ignoring refresh response after logout')
    await expect(authService.refreshToken()).rejects.toThrow('Session is logging out')
    expect(httpClient.post).toHaveBeenCalledOnce()

    vi.mocked(httpClient.post).mockResolvedValue(refreshResponse)
    await authService.login({ email: 'admin@example.com', password: 'password', remember: false })
    await expect(authService.refreshToken()).resolves.toMatchObject({
      token: 'refreshed-access-token',
    })
  })
})
