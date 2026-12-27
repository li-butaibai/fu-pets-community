import { request } from '@/utils/http'
import type {
  CreateUserPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  UserListParams,
  UserVO,
} from './types/user'

export const userApi = {
  list(params: UserListParams) {
    return request<PageResult<UserVO>>({ url: '/users', method: 'get', params, dedupe: true })
  },
  get(id: number) {
    return request<UserVO>({ url: `/users/${id}`, method: 'get', dedupe: true })
  },
  create(payload: CreateUserPayload) {
    return request<UserVO>({ url: '/users', method: 'post', data: payload })
  },
  update(id: number, payload: UpdateUserPayload) {
    return request<UserVO>({ url: `/users/${id}`, method: 'put', data: payload })
  },
  disable(id: number) {
    return request<void>({ url: `/users/${id}/disable`, method: 'post' })
  },
  enable(id: number) {
    return request<void>({ url: `/users/${id}/enable`, method: 'post' })
  },
  resetPassword(id: number, payload: ResetPasswordPayload) {
    return request<void>({ url: `/users/${id}/reset-password`, method: 'post', data: payload })
  },
  remove(id: number) {
    return request<void>({ url: `/users/${id}`, method: 'delete' })
  },
}
