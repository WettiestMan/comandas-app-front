/** field -> list of validation messages, as returned by Laravel (HTTP 422). */
export type ApiValidationErrors = Record<string, string[]>

export interface ApiSuccessResponse<T> {
  success: true
  message?: string
  data: T
}

export interface ApiErrorResponse {
  success: false
  message: string
  errors?: ApiValidationErrors
}

/** Shape of every successful Laravel response body in this project's contract. */
export type ApiResponse<T> = ApiSuccessResponse<T>

export interface ApiErrorBody {
  success?: boolean
  message?: string
  code?: string
  errors?: ApiValidationErrors
}

export interface ApiListResponse<T> {
  data: T[]
  meta?: {
    total: number
    page: number
    pageSize: number
  }
}
