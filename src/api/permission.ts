import { request } from '@/utils/http'
import type {
  CreatePermissionPayload,
  PermissionVO,
  UpdatePermissionPayload,
} from './types/permission'

export const permissionApi = {
  list() {
    return request<PermissionVO[]>({ url: '/permissions', method: 'get', dedupe: true })
  },
  create(payload: CreatePermissionPayload) {
    return request<PermissionVO>({ url: '/permissions', method: 'post', data: payload })
  },
  update(id: number, payload: UpdatePermissionPayload) {
    return request<PermissionVO>({ url: `/permissions/${id}`, method: 'put', data: payload })
  },
  remove(id: number) {
    return request<void>({ url: `/permissions/${id}`, method: 'delete' })
  },
}
