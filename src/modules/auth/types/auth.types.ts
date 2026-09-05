import type { Permission } from '@/constants/permissions'
import type { RoleCode } from '@/constants/roles'

/**
 * Wire-format DTOs matching Laravel's snake_case payloads exactly.
 * `auth.service.ts` maps these into the app-wide camelCase types from
 * `@/types/auth.types` — nothing outside this module should import these.
 */

export interface RoleDto {
  id: number
  code: RoleCode
  name: string
}

export interface RestaurantDto {
  id: number
  name: string
}

export interface BranchDto {
  id: number
  name: string
}

export interface UserDto {
  id: number
  name: string
  email: string
}

export interface SessionResponseDto {
  user: UserDto
  roles: RoleDto[]
  permissions: Permission[]
  restaurant: RestaurantDto | null
  branch: BranchDto | null
  default_route: string | null
}

export interface LoginResponseDto extends SessionResponseDto {
  token: string
  token_type: string
  expires_in: number
}

export type MeResponseDto = SessionResponseDto

export interface ForgotPasswordRequestDto {
  email: string
}

export interface ResetPasswordRequestDto {
  email: string
  token: string
  password: string
  password_confirmation: string
}
