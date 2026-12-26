import axios from 'axios'
import { getRefreshToken, setTokens } from './token'

interface RefreshResult {
  accessToken: string
  refreshToken?: string
}

let isRefreshing = false
let queue: Array<{ resolve: (token: string) => void; reject: (error: unknown) => void }> = []

async function doRefresh(): Promise<string> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) throw new Error('No refresh token')
  const { data } = await axios.post<ApiResponse<RefreshResult>>(
    `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
    { refreshToken },
    { timeout: 15000 },
  )
  if (data.code !== 0 && data.code !== 200) throw new Error(data.message)
  setTokens(data.data.accessToken, data.data.refreshToken)
  return data.data.accessToken
}

/** Single-flight refresh queue: concurrent 401s share one refresh call. */
export function handleRefreshQueue(): Promise<string> {
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => queue.push({ resolve, reject }))
  }
  isRefreshing = true
  return doRefresh()
    .then((token) => {
      queue.forEach((item) => item.resolve(token))
      return token
    })
    .catch((error: unknown) => {
      queue.forEach((item) => item.reject(error))
      throw error
    })
    .finally(() => {
      isRefreshing = false
      queue = []
    })
}
