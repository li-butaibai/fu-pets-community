import { request } from '@/utils/http'
import type { RoleVO } from './types/role'

export const roleApi = {
  list() {
    return request<RoleVO[]>({ url: '/roles', method: 'get', dedupe: true })
  },
}
