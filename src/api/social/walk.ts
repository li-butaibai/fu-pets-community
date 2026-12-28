import { request } from '@/utils/http'
import type { WalkMessagePayload, WalkMessageVO, WalkPayload, WalkVO } from '@/api/types/social'

export const walkApi = {
  create(payload: WalkPayload) {
    return request<WalkVO>({ url: '/walks', method: 'post', data: payload })
  },
  list(params?: Recordable<string | number>) {
    return request<PageResult<WalkVO>>({ url: '/walks', method: 'get', params })
  },
  get(id: number) {
    return request<WalkVO>({ url: `/walks/${id}`, method: 'get' })
  },
  signup(id: number) {
    return request<void>({ url: `/walks/${id}/signups`, method: 'post' })
  },
  confirmSignup(id: number, signupId: number) {
    return request<void>({ url: `/walks/${id}/signups/${signupId}/confirm`, method: 'post' })
  },
  withdrawSignup(id: number, signupId: number) {
    return request<void>({ url: `/walks/${id}/signups/${signupId}`, method: 'delete' })
  },
  checkin(id: number) {
    return request<void>({ url: `/walks/${id}/checkin`, method: 'post' })
  },
  cancel(id: number) {
    return request<void>({ url: `/walks/${id}/cancel`, method: 'post' })
  },
  message(id: number, payload: WalkMessagePayload) {
    return request<WalkMessageVO>({ url: `/walks/${id}/messages`, method: 'post', data: payload })
  },
}
