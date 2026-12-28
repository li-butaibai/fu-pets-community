import { request } from '@/utils/http'
import type { PetPayload, PetVO } from '@/api/types/social'

export const petApi = {
  create(payload: PetPayload) {
    return request<PetVO>({ url: '/pets', method: 'post', data: payload })
  },
  listMine() {
    return request<PetVO[]>({ url: '/pets/mine', method: 'get' })
  },
  get(id: number) {
    return request<PetVO>({ url: `/pets/${id}`, method: 'get' })
  },
  update(id: number, payload: PetPayload) {
    return request<PetVO>({ url: `/pets/${id}`, method: 'put', data: payload })
  },
  remove(id: number, current: boolean) {
    return request<void>({ url: `/pets/${id}`, method: 'delete', params: { current } })
  },
  switchCurrent(id: number) {
    return request<PetVO>({ url: `/pets/${id}/switch`, method: 'post' })
  },
}
