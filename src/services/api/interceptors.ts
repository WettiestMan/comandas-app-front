import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { ROUTES } from '@/constants/routes'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { sessionStorageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'
import { authService } from '@/modules/auth/services/auth.service'

/**
 * Imported lazily (dynamic import) inside the response interceptor, not at
 * module scope, to avoid a require cycle: httpClient -> interceptors ->
 * router -> (layouts/pages) -> services that also import httpClient.
 */
async function navigateImperatively(path: string): Promise<void> {
  const { router } = await import('@/app/router')
  await router.navigate(path, { replace: true })
}

export function attachInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = sessionStorageService.getItem(STORAGE_KEYS.accessToken)

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  })

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const status = error.response?.status
      const original: typeof error.config & { _retry?: boolean } | undefined =
          error.config

      // 401: the token is missing/expired/invalid — drop the local session and
      // send the user back to /login. Real enforcement always lives in Laravel.
      if (status === 401 && !original?._retry) {
        if (original != undefined
          && !original?.url?.includes('/auth/refresh')
        ) {
          original._retry = true;

          try {
            const { token } = await authService.refreshToken()
            sessionStorageService.setItem(STORAGE_KEYS.accessToken, token)

            original.headers.Authorization = `Bearer ${token}`
            return client.request(original)
          } catch {
            await clearSessionHelper()
          }
        } else {
          await clearSessionHelper()
        }
      }

      // 403: authenticated but not authorized for this resource/action.
      if (status === 403) {
        await navigateImperatively(ROUTES.forbidden)
      }

      // 422 (validation) and 5xx are left untouched here — callers read
      // `error.response.data.errors` / use `utils/errorHandler.ts` for a
      // user-safe message instead of leaking technical details.
      return Promise.reject(error)
    },
  )
}

async function clearSessionHelper(): Promise<void> {
  useAuthStore.getState().clearSession()
  await navigateImperatively(ROUTES.login)
}