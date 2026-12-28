import { request } from '@/utils/http'
import type { AdminPetVO, AdminWalkVO, ReportResolvePayload } from '@/api/types/social'

export const adminApi = {
  listPets(params?: Recordable<string | number>) {
    return request<PageResult<AdminPetVO>>({ url: '/admin/pets', method: 'get', params })
  },
  listWalks(params?: Recordable<string | number>) {
    return request<PageResult<AdminWalkVO>>({ url: '/admin/walks', method: 'get', params })
  },
  resolveReport(id: number, payload: ReportResolvePayload) {
    return request<void>({ url: `/admin/reports/${id}/resolve`, method: 'post', data: payload })
  },
}
