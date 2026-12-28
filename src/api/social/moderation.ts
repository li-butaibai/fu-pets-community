import { request } from '@/utils/http'
import type { BlockPayload, ReportPayload } from '@/api/types/social'

export const moderationApi = {
  report(payload: ReportPayload) {
    return request<void>({ url: '/reports', method: 'post', data: payload })
  },
  block(payload: BlockPayload) {
    return request<void>({ url: '/blocks', method: 'post', data: payload })
  },
  unblock(id: number) {
    return request<void>({ url: `/blocks/${id}`, method: 'delete' })
  },
}
