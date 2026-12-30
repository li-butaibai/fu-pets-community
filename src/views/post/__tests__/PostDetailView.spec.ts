import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import type { CommentVO, PetSummary, PostDetailVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({ params: { id: '5' } }),
}))

vi.mock('@/api/social/post', () => ({
  postApi: {
    get: vi.fn(),
    remove: vi.fn(),
    like: vi.fn(),
    listComments: vi.fn(),
    addComment: vi.fn(),
    replyComment: vi.fn(),
    removeComment: vi.fn(),
  },
}))

vi.mock('@/api/social/pet', () => ({ petApi: { get: vi.fn(), listMine: vi.fn() } }))

vi.mock('@/api/social/follow', () => ({
  followApi: { follow: vi.fn(), unfollow: vi.fn() },
}))

vi.mock('@/api/social/moderation', () => ({
  moderationApi: { report: vi.fn() },
}))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { postApi } from '@/api/social/post'
import { petApi } from '@/api/social/pet'
import { followApi } from '@/api/social/follow'
import { moderationApi } from '@/api/social/moderation'
import { useCurrentPetStore } from '@/stores/currentPet'
import PostDetailView from '@/views/post/PostDetailView.vue'

const CURRENT: PetSummary = { id: 1, nickname: '旺财', species: 'DOG', breed: '柯基' }

function detail(overrides: Partial<PostDetailVO> = {}): PostDetailVO {
  return {
    id: 5,
    authorPetId: 2,
    text: '今天天气好，去公园跑了两圈～',
    photos: [],
    visibility: 'PUBLIC',
    likeCount: 32,
    ...overrides,
  }
}

function minePets(authorIsMine: boolean): Array<{ id: number; nickname: string; species: string }> {
  const mine = [{ id: 1, nickname: '旺财', species: 'DOG' }]
  if (authorIsMine) mine.push({ id: 2, nickname: '糯米', species: 'CAT' })
  return mine
}

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useCurrentPetStore().setCurrentPet(CURRENT)
  return mount(PostDetailView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(postApi.get).mockResolvedValue(detail())
  vi.mocked(postApi.listComments).mockResolvedValue([])
  vi.mocked(petApi.get).mockResolvedValue({
    id: 2,
    nickname: '糯米',
    species: 'CAT',
    breed: '英短',
    avatarUrl: '/default-pet.png',
  } as never)
})

describe('PostDetailView', () => {
  it('加载详情并渲染全文与点赞数', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('今天天气好，去公园跑了两圈～')
    expect(wrapper.text()).toContain('糯米')
    expect(wrapper.get('[data-test="like"]').text()).toContain('32')
  })

  it('进入详情页回显历史评论（顶层+回复）并按列表计算 commentCount', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(postApi.listComments).mockResolvedValue([
      {
        id: 201,
        postId: 5,
        authorPetId: 2,
        content: '历史评论',
        createdAt: '2026-12-28T10:00:00',
      },
      {
        id: 202,
        postId: 5,
        authorPetId: 2,
        parentId: 201,
        content: '历史回复',
        createdAt: '2026-12-28T10:01:00',
      },
    ])
    const wrapper = mountView()
    await flushPromises()

    expect(postApi.listComments).toHaveBeenCalledWith(5)
    expect(wrapper.get('[data-test="comment-201"]').text()).toContain('历史评论')
    expect(wrapper.get('[data-test="comment-201"] [data-test="reply-202"]').text()).toContain(
      '历史回复',
    )
    expect(wrapper.get('[data-test="comment"]').text()).toContain('2')
  })

  it('点赞调用 like(id, 当前宠物) 并按 LikeResult 更新', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(postApi.like).mockResolvedValue({ liked: true, likeCount: 33 })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="like"]').trigger('click')
    await flushPromises()

    expect(postApi.like).toHaveBeenCalledWith(5, 1)
    expect(wrapper.get('[data-test="like"]').text()).toContain('33')
  })

  it('按后端 liked/followed 初始化卡片高亮与已关注', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(postApi.get).mockResolvedValue(detail({ liked: true, followed: true }))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.get('[data-test="like"]').classes()).toContain('post__action--liked')
    expect(wrapper.get('[data-test="follow"]').text()).toBe('已关注')
  })

  it('关注作者调 followApi.follow 并显示已关注', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(followApi.follow).mockResolvedValue({
      id: 1,
      followerPetId: 1,
      followingPetId: 2,
      status: 'FOLLOWING',
    })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="follow"]').trigger('click')
    await flushPromises()

    expect(followApi.follow).toHaveBeenCalledWith(2, 1)
    expect(wrapper.get('[data-test="follow"]').text()).toBe('已关注')
  })

  it('评论调用 addComment({petId, content}) 并追加到列表', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(postApi.addComment).mockResolvedValue({
      id: 101,
      postId: 5,
      authorPetId: 1,
      content: '可爱！',
    } satisfies CommentVO)
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="comment-input"]').setValue('可爱！')
    await wrapper.get('[data-test="comment-send"]').trigger('click')
    await flushPromises()

    expect(postApi.addComment).toHaveBeenCalledWith(5, { petId: 1, content: '可爱！' })
    expect(wrapper.get('[data-test="comment-101"]').text()).toContain('可爱！')
    expect(wrapper.get('[data-test="comment-101"]').text()).toContain('旺财')
  })

  it('回复调用 replyComment 并嵌套在父评论下', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(postApi.addComment).mockResolvedValue({
      id: 101,
      postId: 5,
      authorPetId: 1,
      content: '可爱！',
    } satisfies CommentVO)
    vi.mocked(postApi.replyComment).mockResolvedValue({
      id: 102,
      postId: 5,
      authorPetId: 1,
      parentId: 101,
      content: '谢谢～',
    } satisfies CommentVO)
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="comment-input"]').setValue('可爱！')
    await wrapper.get('[data-test="comment-send"]').trigger('click')
    await flushPromises()

    await wrapper.get('[data-test="reply-btn-101"]').trigger('click')
    await wrapper.get('[data-test="reply-input"]').setValue('谢谢～')
    await wrapper.get('[data-test="reply-send"]').trigger('click')
    await flushPromises()

    expect(postApi.replyComment).toHaveBeenCalledWith(101, { petId: 1, content: '谢谢～' })
    expect(wrapper.get('[data-test="comment-101"] [data-test="reply-102"]').text()).toContain(
      '谢谢～',
    )
  })

  it('非作者宠物不显示删除动态；删评论调 removeComment 并移除', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(postApi.addComment).mockResolvedValue({
      id: 101,
      postId: 5,
      authorPetId: 1,
      content: '可爱！',
    } satisfies CommentVO)
    vi.mocked(postApi.removeComment).mockResolvedValue(undefined)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-test="post-delete"]').exists()).toBe(false)

    await wrapper.get('[data-test="comment-input"]').setValue('可爱！')
    await wrapper.get('[data-test="comment-send"]').trigger('click')
    await flushPromises()

    await wrapper.get('[data-test="comment-delete-101"]').trigger('click')
    await flushPromises()

    expect(postApi.removeComment).toHaveBeenCalledWith(101)
    expect(wrapper.find('[data-test="comment-101"]').exists()).toBe(false)
  })

  it('作者宠物是我的宠物时显示删除动态，删除后跳 /hall', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(true) as never)
    vi.mocked(postApi.remove).mockResolvedValue(undefined)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-test="post-delete"]').exists()).toBe(true)

    await wrapper.get('[data-test="post-delete"]').trigger('click')
    await flushPromises()

    expect(postApi.remove).toHaveBeenCalledWith(5)
    expect(routerPush).toHaveBeenCalledWith('/hall')
  })
})

describe('PostDetailView 举报', () => {
  it('非作者动态显示举报入口，选原因提交调用 report(POST)', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(false) as never)
    vi.mocked(moderationApi.report).mockResolvedValue(undefined)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-test="report"]').exists()).toBe(true)

    await wrapper.get('[data-test="report"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-test="report-reason-spam"] input').setValue(true)
    await flushPromises()
    await wrapper.get('[data-test="report-submit"]').trigger('click')
    await flushPromises()

    expect(moderationApi.report).toHaveBeenCalledWith({
      targetType: 'POST',
      targetId: 5,
      reason: '垃圾广告',
    })
  })

  it('作者动态不显示举报入口', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue(minePets(true) as never)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-test="post-delete"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="report"]').exists()).toBe(false)
  })
})
