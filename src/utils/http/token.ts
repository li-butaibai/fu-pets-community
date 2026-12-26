import { localCache } from '@/utils/storage'
import { STORAGE_KEYS } from '@/constants'

export function getAccessToken(): string {
  return localCache.get(STORAGE_KEYS.token) ?? ''
}

export function getRefreshToken(): string {
  return localCache.get(STORAGE_KEYS.refreshToken) ?? ''
}

export function setTokens(accessToken: string, refreshToken?: string): void {
  localCache.set(STORAGE_KEYS.token, accessToken)
  if (refreshToken) localCache.set(STORAGE_KEYS.refreshToken, refreshToken)
}

export function clearTokens(): void {
  localCache.remove(STORAGE_KEYS.token)
  localCache.remove(STORAGE_KEYS.refreshToken)
}
