import { request } from '@/utils/http'
import type {
  WalkMessagePayload,
  WalkMessageVO,
  WalkPayload,
  WalkSignupVO,
  WalkVO,
} from '@/api/types/social'

export const walkApi = {
  create(payload: WalkPayload) {
    return request<WalkVO>({ url: '/walks', method: 'post', data: payload })
  },
  list() {
    return request<WalkVO[]>({ url: '/walks', method: 'get' })
  },
  get(id: number) {
    return request<WalkVO>({ url: `/walks/${id}`, method: 'get' })
  },
  signup(id: number, petId: number) {
    return request<WalkSignupVO>({ url: `/walks/${id}/signups`, method: 'post', data: { petId } })
  },
  confirmSignup(id: number, signupId: number) {
    return request<WalkVO>({ url: `/walks/${id}/signups/${signupId}/confirm`, method: 'post' })
  },
  withdrawSignup(id: number, signupId: number) {
    return request<WalkVO>({ url: `/walks/${id}/signups/${signupId}`, method: 'delete' })
  },
  checkin(id: number, petId: number) {
    return request<WalkVO>({ url: `/walks/${id}/checkin`, method: 'post', data: { petId } })
  },
  cancel(id: number) {
    return request<WalkVO>({ url: `/walks/${id}/cancel`, method: 'post' })
  },
  message(id: number, payload: WalkMessagePayload) {
    return request<WalkMessageVO>({ url: `/walks/${id}/messages`, method: 'post', data: payload })
  },
}
