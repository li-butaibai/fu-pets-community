import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/api/social/notification', () => ({
  notificationApi: { list: vi.fn(), markRead: vi.fn() },
}))

import { notificationApi } from '@/api/social/notification'
import { useNotificationStore } from '@/stores/notification'
import type { NotificationVO } from '@/api/types/social'

function items(): NotificationVO[] {
  return [
    {
      id: 1,
      type: 'FOLLOW_REQUEST',
      refType: 'FOLLOW_REQUEST',
      refId: 100,
      read: false,
      createdAt: '2026-12-28T10:00:00',
    },
    {
      id: 2,
      type: 'LIKED',
      refType: 'POST',
      refId: 5,
      read: true,
      createdAt: '2026-12-28T09:00:00',
    },
  ]
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('notification store', () => {
  it('load 拉取列表，unreadCount 统计未读条数', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue(items())
    const store = useNotificationStore()

    await store.load()

    expect(notificationApi.list).toHaveBeenCalled()
    expect(store.notifications).toHaveLength(2)
    expect(store.unreadCount).toBe(1)
  })

  it('markRead 调接口并把该条翻成已读，未读数随之减一', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue(items())
    vi.mocked(notificationApi.markRead).mockResolvedValue()
    const store = useNotificationStore()
    await store.load()

    await store.markRead(1)

    expect(notificationApi.markRead).toHaveBeenCalledWith(1)
    expect(store.notifications.find((n) => n.id === 1)?.read).toBe(true)
    expect(store.unreadCount).toBe(0)
  })

  it('markRead 对已读通知幂等：仍为已读，未读数不变', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue(items())
    vi.mocked(notificationApi.markRead).mockResolvedValue()
    const store = useNotificationStore()
    await store.load()

    await store.markRead(2)

    expect(store.notifications.find((n) => n.id === 2)?.read).toBe(true)
    expect(store.unreadCount).toBe(1)
  })
})
