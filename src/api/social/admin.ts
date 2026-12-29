import { request } from '@/utils/http'
import type {
  AdminPetListParams,
  AdminPetVO,
  AdminWalkListParams,
  AdminWalkVO,
  ReportResolvePayload,
} from '@/api/types/social'

export const adminApi = {
  listPets(params?: AdminPetListParams) {
    return request<AdminPetVO[]>({ url: '/admin/pets', method: 'get', params })
  },
  listWalks(params?: AdminWalkListParams) {
    return request<AdminWalkVO[]>({ url: '/admin/walks', method: 'get', params })
  },
  resolveReport(id: number, payload: ReportResolvePayload) {
    return request<void>({ url: `/admin/reports/${id}/resolve`, method: 'post', data: payload })
  },
}
