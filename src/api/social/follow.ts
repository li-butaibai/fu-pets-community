import { request } from '@/utils/http'
import type { FollowResult, FollowStatusResult, PetSummary } from '@/api/types/social'

export const followApi = {
  /** 关注目标宠物；follower（当前宠物）由请求体 `petId` 显式携带（后端不落库当前宠物）。 */
  follow(targetPetId: number, followerPetId: number) {
    return request<FollowResult>({
      url: `/pets/${targetPetId}/follow`,
      method: 'post',
      data: { petId: followerPetId },
    })
  },
  /** 取消关注（FOLLOWING）或撤回请求（PENDING），删关系行。 */
  unfollow(targetPetId: number, followerPetId: number) {
    return request<void>({
      url: `/pets/${targetPetId}/follow`,
      method: 'delete',
      params: { petId: followerPetId },
    })
  },
  /** 查询当前宠物对目标宠物的关注状态（NONE/PENDING/FOLLOWING/REJECTED）。 */
  followStatus(targetPetId: number, followerPetId: number) {
    return request<FollowStatusResult>({
      url: `/pets/${targetPetId}/follow-status`,
      method: 'get',
      params: { petId: followerPetId },
    })
  },
  followers(petId: number) {
    return request<PetSummary[]>({ url: `/pets/${petId}/followers`, method: 'get' })
  },
  following(petId: number) {
    return request<PetSummary[]>({ url: `/pets/${petId}/following`, method: 'get' })
  },
  approveRequest(id: number) {
    return request<void>({ url: `/follow-requests/${id}/approve`, method: 'post' })
  },
  rejectRequest(id: number) {
    return request<void>({ url: `/follow-requests/${id}/reject`, method: 'post' })
  },
}
