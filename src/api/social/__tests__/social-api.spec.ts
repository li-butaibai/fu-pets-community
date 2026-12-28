import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/http', () => ({
  request: vi.fn(),
  requestRaw: vi.fn(),
}))

import { request } from '@/utils/http'
import { petApi } from '@/api/social/pet'
import { postApi } from '@/api/social/post'
import { followApi } from '@/api/social/follow'
import { hallApi } from '@/api/social/hall'
import { walkApi } from '@/api/social/walk'
import { moderationApi } from '@/api/social/moderation'
import { notificationApi } from '@/api/social/notification'
import { adminApi } from '@/api/social/admin'
import { uploadImage } from '@/api/social/common'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('social api 模块骨架', () => {
  it('petApi 映射 /pets 各端点', () => {
    const payload = { species: 'DOG' as const, nickname: '旺财', avatarUrl: '/a.png' }

    petApi.listMine()
    expect(request).toHaveBeenLastCalledWith({ url: '/pets/mine', method: 'get' })

    petApi.get(3)
    expect(request).toHaveBeenLastCalledWith({ url: '/pets/3', method: 'get' })

    petApi.switchCurrent(3)
    expect(request).toHaveBeenLastCalledWith({ url: '/pets/3/switch', method: 'post' })

    petApi.create(payload)
    expect(request).toHaveBeenLastCalledWith({ url: '/pets', method: 'post', data: payload })

    petApi.update(3, payload)
    expect(request).toHaveBeenLastCalledWith({ url: '/pets/3', method: 'put', data: payload })

    petApi.remove(3, false)
    expect(request).toHaveBeenLastCalledWith({
      url: '/pets/3',
      method: 'delete',
      params: { current: false },
    })

    petApi.remove(3, true)
    expect(request).toHaveBeenLastCalledWith({
      url: '/pets/3',
      method: 'delete',
      params: { current: true },
    })
  })

  it('postApi 映射发布/详情/点赞/评论/回复/删除端点（含 petId）', () => {
    postApi.create({ petId: 1, text: 'hi', photos: [], visibility: 'PUBLIC' })
    expect(request).toHaveBeenLastCalledWith({
      url: '/posts',
      method: 'post',
      data: { petId: 1, text: 'hi', photos: [], visibility: 'PUBLIC' },
    })

    postApi.get(7)
    expect(request).toHaveBeenLastCalledWith({ url: '/posts/7', method: 'get' })

    postApi.remove(7)
    expect(request).toHaveBeenLastCalledWith({ url: '/posts/7', method: 'delete' })

    postApi.like(7, 1)
    expect(request).toHaveBeenLastCalledWith({
      url: '/posts/7/like',
      method: 'post',
      data: { petId: 1 },
    })

    postApi.addComment(7, { petId: 1, content: 'hi' })
    expect(request).toHaveBeenLastCalledWith({
      url: '/posts/7/comments',
      method: 'post',
      data: { petId: 1, content: 'hi' },
    })

    postApi.replyComment(9, { petId: 1, content: 're' })
    expect(request).toHaveBeenLastCalledWith({
      url: '/comments/9/reply',
      method: 'post',
      data: { petId: 1, content: 're' },
    })

    postApi.removeComment(9)
    expect(request).toHaveBeenLastCalledWith({ url: '/comments/9', method: 'delete' })
  })

  it('followApi 映射关注/取消/列表/审核端点（follower 以 petId 携带）', () => {
    followApi.follow(5, 1)
    expect(request).toHaveBeenLastCalledWith({
      url: '/pets/5/follow',
      method: 'post',
      data: { petId: 1 },
    })

    followApi.unfollow(5, 1)
    expect(request).toHaveBeenLastCalledWith({
      url: '/pets/5/follow',
      method: 'delete',
      params: { petId: 1 },
    })

    followApi.following(5)
    expect(request).toHaveBeenLastCalledWith({ url: '/pets/5/following', method: 'get' })

    followApi.followers(5)
    expect(request).toHaveBeenLastCalledWith({ url: '/pets/5/followers', method: 'get' })

    followApi.approveRequest(11)
    expect(request).toHaveBeenLastCalledWith({ url: '/follow-requests/11/approve', method: 'post' })

    followApi.rejectRequest(11)
    expect(request).toHaveBeenLastCalledWith({ url: '/follow-requests/11/reject', method: 'post' })
  })

  it('hallApi 映射频道/信息流/订阅端点（feedFollow 携带 petId）', () => {
    hallApi.channels()
    expect(request).toHaveBeenLastCalledWith({ url: '/channels', method: 'get' })

    hallApi.feedFollow(1)
    expect(request).toHaveBeenLastCalledWith({
      url: '/feed/follow',
      method: 'get',
      params: { petId: 1 },
    })

    hallApi.feedRecommend()
    expect(request).toHaveBeenLastCalledWith({ url: '/feed/recommend', method: 'get' })

    hallApi.feedByChannel('DOG')
    expect(request).toHaveBeenLastCalledWith({ url: '/feed/channel/DOG', method: 'get' })

    hallApi.subscribe('CAT')
    expect(request).toHaveBeenLastCalledWith({ url: '/channel-subscriptions/CAT', method: 'post' })

    hallApi.unsubscribe('CAT')
    expect(request).toHaveBeenLastCalledWith({
      url: '/channel-subscriptions/CAT',
      method: 'delete',
    })
  })

  it('walkApi 映射报名/签到/确认端点', () => {
    walkApi.signup(9)
    expect(request).toHaveBeenLastCalledWith({ url: '/walks/9/signups', method: 'post' })

    walkApi.confirmSignup(9, 2)
    expect(request).toHaveBeenLastCalledWith({ url: '/walks/9/signups/2/confirm', method: 'post' })

    walkApi.checkin(9)
    expect(request).toHaveBeenLastCalledWith({ url: '/walks/9/checkin', method: 'post' })
  })

  it('moderationApi 映射举报/拉黑端点', () => {
    moderationApi.report({ targetType: 'POST', targetId: 1, reason: 'x' })
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ url: '/reports', method: 'post' }),
    )

    moderationApi.block({ level: 'PET', targetPetId: 2 })
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ url: '/blocks', method: 'post' }),
    )
  })

  it('moderationApi.block 透传 payload，unblock 映射 DELETE /blocks/:id', () => {
    moderationApi.block({ level: 'ACCOUNT', targetAccountId: 7 })
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: '/blocks',
        method: 'post',
        data: { level: 'ACCOUNT', targetAccountId: 7 },
      }),
    )

    moderationApi.unblock(5)
    expect(request).toHaveBeenLastCalledWith({ url: '/blocks/5', method: 'delete' })
  })

  it('notificationApi 映射通知列表/已读端点', () => {
    notificationApi.list()
    expect(request).toHaveBeenLastCalledWith({ url: '/notifications', method: 'get' })

    notificationApi.markRead(5)
    expect(request).toHaveBeenLastCalledWith({ url: '/notifications/5/read', method: 'post' })
  })

  it('adminApi 映射后台宠物/约遛/举报处理端点', () => {
    adminApi.listPets()
    expect(request).toHaveBeenLastCalledWith({ url: '/admin/pets', method: 'get' })

    adminApi.listWalks()
    expect(request).toHaveBeenLastCalledWith({ url: '/admin/walks', method: 'get' })

    adminApi.resolveReport(4, { action: 'OFFLINE' })
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ url: '/admin/reports/4/resolve', method: 'post' }),
    )
  })

  it('uploadImage 以 multipart POST 到 /social/files', () => {
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    uploadImage(file)

    expect(request).toHaveBeenCalledTimes(1)
    const [config] = vi.mocked(request).mock.calls[0]
    expect(config.url).toBe('/social/files')
    expect(config.method).toBe('post')
  })
})
