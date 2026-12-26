import axios from 'axios'
import type { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios'
import { addPending, removePending, clearPending } from './cancel'
import { handleRefreshQueue } from './refresh'
import { getAccessToken, clearTokens } from './token'
import { shouldRetry, backoffDelay } from './retry'
import type { RetryConfig } from './retry'
import { feedback } from '@/utils/feedback'

export class AppHttpError extends Error {
  code: number
  status: number | undefined

  constructor(code: number, message: string, status?: number) {
    super(message)
    this.name = 'AppHttpError'
    this.code = code
    this.status = status
  }
}

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 15000,
})

service.interceptors.request.use((config) => {
  addPending(config)
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

service.interceptors.response.use(
  (response: AxiosResponse) => {
    removePending(response.config)
    return response
  },
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined
    if (!config) return Promise.reject(error)
    removePending(config)

    // 401 — try a single-flight refresh, then replay the original request.
    if (error.response?.status === 401 && !config.url?.includes('/auth/refresh')) {
      try {
        const token = await handleRefreshQueue()
        config.headers = { ...config.headers, Authorization: `Bearer ${token}` }
        return service.request(config)
      } catch {
        clearTokens()
        feedback.error('登录已过期，请重新登录')
        const redirect = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.replace(`/login?redirect=${redirect}`)
        return Promise.reject(error)
      }
    }

    // Bounded retry for idempotent requests (network / 5xx errors).
    if (shouldRetry(error, config)) {
      const retried = config.__retried ?? 0
      config.__retried = retried + 1
      await new Promise((resolve) => setTimeout(resolve, backoffDelay(retried)))
      return service.request(config)
    }

    const body = error.response?.data as ApiResponse<unknown> | undefined
    const message = body?.message || error.message || '网络错误'
    if (!config.silentError) feedback.error(message)
    return Promise.reject(error)
  },
)

/** Type-safe request helper that unwraps the unified `ApiResponse<T>` envelope. */
export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await service.request<ApiResponse<T>>(config)
  const body = response.data
  if (body.code === 0 || body.code === 200) return body.data
  const error = new AppHttpError(body.code, body.message, response.status)
  if (!config.silentError) feedback.error(body.message || '请求失败')
  throw error
}

/** Raw request passthrough (for file downloads / blobs). */
export async function requestRaw(config: AxiosRequestConfig): Promise<AxiosResponse> {
  return service.request(config)
}

export function cancelAllPendingRequests(): void {
  clearPending()
}

export default service
