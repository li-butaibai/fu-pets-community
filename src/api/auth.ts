import { request } from '@/utils/http'
import type { LoginPayload, LoginResult, UserProfile } from './types/auth'

export const authApi = {
  login(payload: LoginPayload) {
    return request<LoginResult>({
      url: '/auth/login',
      method: 'post',
      data: payload,
      silentError: true,
    })
  },
  getProfile() {
    return request<UserProfile>({ url: '/auth/profile', method: 'get' })
  },
  logout() {
    return request<void>({ url: '/auth/logout', method: 'post', silentError: true })
  },
}
