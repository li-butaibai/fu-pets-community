import { request } from '@/utils/http'
import type { FollowRequestVO, PetSummary } from '@/api/types/social'

export const followApi = {
  follow(petId: number) {
    return request<void>({ url: `/pets/${petId}/follow`, method: 'post' })
  },
  unfollow(petId: number) {
    return request<void>({ url: `/pets/${petId}/follow`, method: 'delete' })
  },
  followers(petId: number) {
    return request<PetSummary[]>({ url: `/pets/${petId}/followers`, method: 'get' })
  },
  following(petId: number) {
    return request<PetSummary[]>({ url: `/pets/${petId}/following`, method: 'get' })
  },
  requests() {
    return request<FollowRequestVO[]>({ url: '/follow-requests', method: 'get' })
  },
  approveRequest(id: number) {
    return request<void>({ url: `/follow-requests/${id}/approve`, method: 'post' })
  },
  rejectRequest(id: number) {
    return request<void>({ url: `/follow-requests/${id}/reject`, method: 'post' })
  },
}
