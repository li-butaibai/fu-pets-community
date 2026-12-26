import { request } from '@/utils/http'
import type { CreateRolePayload, RoleVO, UpdateRolePayload } from './types/role'

export const roleApi = {
  list() {
    return request<RoleVO[]>({ url: '/roles', method: 'get', dedupe: true })
  },
  create(payload: CreateRolePayload) {
    return request<RoleVO>({ url: '/roles', method: 'post', data: payload })
  },
  update(id: number, payload: UpdateRolePayload) {
    return request<RoleVO>({ url: `/roles/${id}`, method: 'put', data: payload })
  },
  remove(id: number) {
    return request<void>({ url: `/roles/${id}`, method: 'delete' })
  },
}
