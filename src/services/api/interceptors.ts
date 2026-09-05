import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { ROUTES } from '@/constants/routes'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { storageService } from '@/services/storage/storage.service'
import { useAuthStore } from '@/store/auth.store'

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
    const token = storageService.getItem(STORAGE_KEYS.accessToken)

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  })

  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const status = error.response?.status

      // 401: the token is missing/expired/invalid — drop the local session and
      // send the user back to /login. Real enforcement always lives in Laravel.
      if (status === 401) {
        useAuthStore.getState().clearSession()
        void navigateImperatively(ROUTES.login)
      }

      // 403: authenticated but not authorized for this resource/action.
      if (status === 403) {
        void navigateImperatively(ROUTES.forbidden)
      }

      // 422 (validation) and 5xx are left untouched here — callers read
      // `error.response.data.errors` / use `utils/errorHandler.ts` for a
      // user-safe message instead of leaking technical details.
      return Promise.reject(error)
    },
  )
}
