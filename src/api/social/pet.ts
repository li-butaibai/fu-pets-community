import { request } from '@/utils/http'
import type { PetPayload, PetSummary, PetVO } from '@/api/types/social'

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
  remove(id: number) {
    return request<void>({ url: `/pets/${id}`, method: 'delete' })
  },
  switchCurrent(id: number) {
    return request<PetSummary>({ url: `/pets/${id}/switch`, method: 'post' })
  },
}
