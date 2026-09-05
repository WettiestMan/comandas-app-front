export const STORAGE_KEYS = {
  accessToken: 'comandas.access_token',
  refreshToken: 'comandas.refresh_token',
  user: 'comandas.user',
  restaurantId: 'comandas.restaurant_id',
  branchId: 'comandas.branch_id',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
