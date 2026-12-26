import type { AxiosError, AxiosRequestConfig } from 'axios'

export interface RetryConfig extends AxiosRequestConfig {
  __retried?: number
}

export function shouldRetry(error: AxiosError, config: RetryConfig): boolean {
  if (error.code === 'ERR_CANCELED') return false
  const method = (config.method ?? 'get').toLowerCase()
  if (method !== 'get' && method !== 'head') return false
  const retried = config.__retried ?? 0
  const maxRetry = config.retry ?? 2
  if (retried >= maxRetry) return false
  if (!error.response) return true
  return error.response.status >= 500 && error.response.status !== 501
}

export function backoffDelay(retried: number): number {
  return 500 * 2 ** retried
}
