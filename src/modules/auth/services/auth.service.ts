import { API_ENDPOINTS } from '@/services/api/endpoints'
import { httpClient } from '@/services/api/httpClient'
import type { ApiResponse } from '@/types/api.types'
import type { AuthSession, LoginCredentials } from '@/types/auth.types'
import type {
  ForgotPasswordRequestDto,
  LoginResponseDto,
  MeResponseDto,
  ResetPasswordRequestDto,
  SessionResponseDto,
} from '@/modules/auth/types/auth.types'

export interface LoginResult {
  session: AuthSession
  token: string
}

function mapSession(dto: SessionResponseDto): AuthSession {
  return {
    user: dto.user,
    roles: dto.roles,
    permissions: dto.permissions,
    restaurant: dto.restaurant,
    branch: dto.branch,
    defaultRoute: dto.default_route,
  }
}

const DEFAULT_FORGOT_PASSWORD_MESSAGE =
  'Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.'
const DEFAULT_RESET_PASSWORD_MESSAGE = 'Contraseña actualizada correctamente.'

let refreshPromise: Promise<LoginResult> | null = null
let refreshGeneration = 0
let refreshBlocked = false

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    const { data } = await httpClient.post<ApiResponse<LoginResponseDto>>(API_ENDPOINTS.auth.login, {
      email: credentials.email,
      password: credentials.password,
      remember: credentials.remember,
    }, { withCredentials: true })

    refreshGeneration += 1
    refreshBlocked = false
    refreshPromise = null
    return { session: mapSession(data.data), token: data.data.token }
  },

  async logout(): Promise<void> {
    await httpClient.post(API_ENDPOINTS.auth.logout, undefined, { withCredentials: true })
  },

  async me(): Promise<AuthSession> {
    const { data } = await httpClient.get<ApiResponse<MeResponseDto>>(API_ENDPOINTS.auth.me, {
      withCredentials: true,
    })
    return mapSession(data.data)
  },

  async forgotPassword(payload: ForgotPasswordRequestDto): Promise<string> {
    const { data } = await httpClient.post<ApiResponse<unknown>>(
      API_ENDPOINTS.auth.forgotPassword,
      payload,
      { withCredentials: true },
    )
    return data.message ?? DEFAULT_FORGOT_PASSWORD_MESSAGE
  },

  async resetPassword(payload: ResetPasswordRequestDto): Promise<string> {
    const { data } = await httpClient.post<ApiResponse<unknown>>(
      API_ENDPOINTS.auth.resetPassword,
      payload,
      { withCredentials: true },
    )
    return data.message ?? DEFAULT_RESET_PASSWORD_MESSAGE
  },

  refreshToken(): Promise<LoginResult> {
    if (refreshBlocked) {
      return Promise.reject(new Error('Session is logging out'))
    }

    if (!refreshPromise) {
      const generation = refreshGeneration
      refreshPromise = httpClient
        .post<ApiResponse<LoginResponseDto>>(
          API_ENDPOINTS.auth.refreshToken,
          undefined,
          { withCredentials: true },
        )
        .then(({ data }) => {
          if (generation !== refreshGeneration || refreshBlocked) {
            throw new Error('Ignoring refresh response after logout')
          }

          return { session: mapSession(data.data), token: data.data.token }
        })
        .finally(() => {
          if (generation === refreshGeneration) {
            refreshPromise = null
          }
        })
    }

    return refreshPromise
  },

  invalidatePendingRefresh(): void {
    refreshGeneration += 1
    refreshBlocked = true
    refreshPromise = null
  }
}
