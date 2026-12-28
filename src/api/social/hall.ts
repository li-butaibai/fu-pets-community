import { request } from '@/utils/http'
import type { ChannelVO, PostDetailVO, Species } from '@/api/types/social'

export const hallApi = {
  channels() {
    return request<ChannelVO[]>({ url: '/channels', method: 'get' })
  },
  /** 推荐频道信息流（账号级；后端已按兴趣+新鲜度+热度+多样性重排排序，前端不重排）。 */
  feedRecommend() {
    return request<PostDetailVO[]>({ url: '/feed/recommend', method: 'get' })
  },
  /** 关注频道信息流；petId 为当前宠物，后端校验归属。 */
  feedFollow(petId: number) {
    return request<PostDetailVO[]>({ url: '/feed/follow', method: 'get', params: { petId } })
  },
  /** 类型频道信息流。 */
  feedByChannel(species: Species) {
    return request<PostDetailVO[]>({ url: `/feed/channel/${species}`, method: 'get' })
  },
  subscribe(species: Species) {
    return request<void>({ url: `/channel-subscriptions/${species}`, method: 'post' })
  },
  unsubscribe(species: Species) {
    return request<void>({ url: `/channel-subscriptions/${species}`, method: 'delete' })
  },
}
