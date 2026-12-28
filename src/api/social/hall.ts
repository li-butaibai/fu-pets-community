import { request } from '@/utils/http'
import type { ChannelVO, PostVO, Species } from '@/api/types/social'

export const hallApi = {
  channels() {
    return request<ChannelVO[]>({ url: '/channels', method: 'get' })
  },
  feedRecommend() {
    return request<PostVO[]>({ url: '/feed/recommend', method: 'get' })
  },
  feedFollow() {
    return request<PostVO[]>({ url: '/feed/follow', method: 'get' })
  },
  feedByChannel(species: Species) {
    return request<PostVO[]>({ url: `/feed/channel/${species}`, method: 'get' })
  },
  subscribe(species: Species) {
    return request<void>({ url: `/channel-subscriptions/${species}`, method: 'post' })
  },
  unsubscribe(species: Species) {
    return request<void>({ url: `/channel-subscriptions/${species}`, method: 'delete' })
  },
}
