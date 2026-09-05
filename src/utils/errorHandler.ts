import axios from 'axios'

export interface AppError {
  message: string
  status?: number
  code?: string
}

const DEFAULT_MESSAGE = 'Ha ocurrido un error. Inténtalo de nuevo.'

function extractMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') {
    return undefined
  }

  if ('message' in data && typeof data.message === 'string' && data.message.trim()) {
    return data.message
  }

  return undefined
}

/**
 * Normalizes unknown errors (including Axios) into a user-safe AppError.
 * Avoid exposing internal stack traces or raw technical details to end users.
 */
export function normalizeError(error: unknown): AppError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    const code =
      typeof error.response?.data === 'object' &&
      error.response.data !== null &&
      'code' in error.response.data &&
      typeof error.response.data.code === 'string'
        ? error.response.data.code
        : undefined

    if (status === 401) {
      return { message: 'Sesión expirada. Inicia sesión nuevamente.', status, code }
    }

    if (status === 403) {
      return { message: 'No tienes permisos para realizar esta acción.', status, code }
    }

    if (status === 404) {
      return { message: 'El recurso solicitado no existe.', status, code }
    }

    if (status !== undefined && status >= 500) {
      return { message: 'Error del servidor. Inténtalo más tarde.', status, code }
    }

    return {
      message: extractMessage(error.response?.data) ?? DEFAULT_MESSAGE,
      status,
      code,
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: DEFAULT_MESSAGE }
  }

  return { message: DEFAULT_MESSAGE }
}

export function getErrorMessage(error: unknown): string {
  return normalizeError(error).message
}
