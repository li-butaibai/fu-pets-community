import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({}),
}))

vi.mock('@/api/social/notification', () => ({
  notificationApi: { list: vi.fn(), markRead: vi.fn() },
}))

vi.mock('@/api/social/follow', () => ({
  followApi: { approveRequest: vi.fn(), rejectRequest: vi.fn() },
}))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), error: vi.fn() },
}))

import { notificationApi } from '@/api/social/notification'
import { followApi } from '@/api/social/follow'
import NotificationsView from '@/views/notification/NotificationsView.vue'
import type { NotificationVO } from '@/api/types/social'

function items(): NotificationVO[] {
  return [
    {
      id: 4,
      type: 'FOLLOW_REQUEST',
      refType: 'FOLLOW_REQUEST',
      refId: 100,
      read: false,
      createdAt: '2026-12-28T10:00:00',
    },
    {
      id: 3,
      type: 'LIKED',
      refType: 'POST',
      refId: 5,
      read: false,
      createdAt: '2026-12-28T09:00:00',
    },
    {
      id: 2,
      type: 'FOLLOWED',
      refType: 'PET',
      refId: 7,
      read: true,
      createdAt: '2026-12-28T08:00:00',
    },
  ]
}

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(NotificationsView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('NotificationsView', () => {
  it('渲染通知列表，未读条带未读标记', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue(items())
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.findAll('[data-test^="notice-"]')).toHaveLength(3)
    expect(wrapper.findAll('[data-test="unread-dot"]')).toHaveLength(2)
    expect(wrapper.text()).toContain('收到关注请求')
    expect(wrapper.text()).toContain('你的动态被点赞')
  })

  it('关注请求渲染同意/拒绝，点同意调 approveRequest 并标记已读', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue(items())
    vi.mocked(notificationApi.markRead).mockResolvedValue()
    vi.mocked(followApi.approveRequest).mockResolvedValue(undefined)
    const wrapper = mountView()
    await flushPromises()

    const followItem = wrapper.get('[data-test="notice-4"]')
    expect(followItem.text()).toContain('同意')
    expect(followItem.text()).toContain('拒绝')

    await followItem.get('[data-test="approve"]').trigger('click')
    await flushPromises()

    expect(followApi.approveRequest).toHaveBeenCalledWith(100)
    expect(notificationApi.markRead).toHaveBeenCalledWith(4)
    expect(wrapper.findAll('[data-test="unread-dot"]')).toHaveLength(1)
  })

  it('点未读 PET 通知标记已读并跳转宠物档案', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue([
      {
        id: 9,
        type: 'FOLLOWED',
        refType: 'PET',
        refId: 7,
        read: false,
        createdAt: '2026-12-28T10:00:00',
      },
    ])
    vi.mocked(notificationApi.markRead).mockResolvedValue()
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="notice-9"]').trigger('click')
    await flushPromises()

    expect(notificationApi.markRead).toHaveBeenCalledWith(9)
    expect(routerPush).toHaveBeenCalledWith('/pets/7')
  })

  it('点 POST 通知标记已读并跳转动态详情', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue([
      {
        id: 3,
        type: 'LIKED',
        refType: 'POST',
        refId: 5,
        read: false,
        createdAt: '2026-12-28T10:00:00',
      },
    ])
    vi.mocked(notificationApi.markRead).mockResolvedValue()
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="notice-3"]').trigger('click')
    await flushPromises()

    expect(notificationApi.markRead).toHaveBeenCalledWith(3)
    expect(routerPush).toHaveBeenCalledWith('/posts/5')
  })

  it('点 WALK 通知标记已读并跳转约遛详情', async () => {
    vi.mocked(notificationApi.list).mockResolvedValue([
      {
        id: 3,
        type: 'LIKED',
        refType: 'WALK',
        refId: 5,
        read: false,
        createdAt: '2026-12-28T10:00:00',
      },
    ])
    vi.mocked(notificationApi.markRead).mockResolvedValue()
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="notice-3"]').trigger('click')
    await flushPromises()

    expect(notificationApi.markRead).toHaveBeenCalledWith(3)
    expect(routerPush).toHaveBeenCalledWith('/walk/5')
  })
})
