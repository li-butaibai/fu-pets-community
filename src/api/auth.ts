import { request } from '@/utils/http'
import type { LoginPayload, LoginResult, RegisterPayload, UserProfile } from './types/auth'

export const authApi = {
  login(payload: LoginPayload) {
    return request<LoginResult>({
      url: '/auth/login',
      method: 'post',
      data: payload,
      silentError: true,
    })
  },
  register(payload: RegisterPayload) {
    return request<void>({
      url: '/auth/register',
      method: 'post',
      data: payload,
      silentError: true,
    })
  },
  getProfile() {
    return request<UserProfile>({ url: '/auth/profile', method: 'get' })
  },
  logout(refreshToken: string) {
    return request<void>({
      url: '/auth/logout',
      method: 'post',
      data: { refreshToken },
      silentError: true,
    })
  },
}
