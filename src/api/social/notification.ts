import { request } from '@/utils/http'
import type { NotificationVO } from '@/api/types/social'

export const notificationApi = {
  list() {
    return request<NotificationVO[]>({ url: '/notifications', method: 'get' })
  },
  markRead(id: number) {
    return request<void>({ url: `/notifications/${id}/read`, method: 'post' })
  },
}
