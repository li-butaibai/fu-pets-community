import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { ChannelVO, PetSummary, PostDetailVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/api/social/hall', () => ({
  hallApi: {
    channels: vi.fn(),
    feedFollow: vi.fn(),
    feedByChannel: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    feedRecommend: vi.fn(),
  },
}))

vi.mock('@/api/social/pet', () => ({ petApi: { get: vi.fn() } }))

vi.mock('@/api/social/post', () => ({ postApi: { like: vi.fn() } }))

vi.mock('@/api/social/follow', () => ({
  followApi: { follow: vi.fn(), unfollow: vi.fn() },
}))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { hallApi } from '@/api/social/hall'
import { petApi } from '@/api/social/pet'
import { postApi } from '@/api/social/post'
import { followApi } from '@/api/social/follow'
import { feedback } from '@/utils/feedback'
import HallView from '@/views/hall/HallView.vue'

const CURRENT: PetSummary = { id: 1, nickname: '旺财', species: 'DOG' }

function speciesChannel(partial: Partial<ChannelVO>): ChannelVO {
  return {
    type: 'SPECIES',
    species: 'DOG',
    name: '狗狗频道',
    defaultVisible: false,
    subscribed: false,
    ...partial,
  }
}

const DEFAULT_CHANNELS: ChannelVO[] = [
  { type: 'RECOMMEND', species: null, name: '推荐', defaultVisible: true, subscribed: false },
  { type: 'FOLLOW', species: null, name: '关注', defaultVisible: true, subscribed: false },
  speciesChannel({ species: 'DOG', name: '狗狗频道', defaultVisible: true }),
  speciesChannel({ species: 'CAT', name: '猫猫频道' }),
]

function postDetail(overrides: Partial<PostDetailVO> = {}): PostDetailVO {
  return {
    id: 5,
    authorPetId: 2,
    text: '今天天气超好',
    photos: [],
    visibility: 'PUBLIC',
    likeCount: 32,
    ...overrides,
  }
}

function mountView(currentPet?: PetSummary) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (currentPet) useCurrentPetStore(pinia).setCurrentPet(currentPet)
  return mount(HallView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.mocked(hallApi.channels).mockResolvedValue(DEFAULT_CHANNELS)
  vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail()])
  vi.mocked(petApi.get).mockResolvedValue({
    id: 2,
    nickname: '糯米',
    species: 'CAT',
    breed: '英短',
  })
})

describe('HallView', () => {
  it('按 channels 渲染频道标签，默认落在推荐频道并渲染推荐动态（带推荐·探索标记）', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.get('[data-test="tab-RECOMMEND"]').text()).toContain('推荐')
    expect(wrapper.get('[data-test="tab-FOLLOW"]').text()).toContain('关注')
    expect(wrapper.get('[data-test="tab-SPECIES-DOG"]').text()).toContain('狗狗频道')
    expect(wrapper.get('[data-test="tab-SPECIES-CAT"]').text()).toContain('猫猫频道')
    // 未订阅非默认的猫猫频道带「＋关注频道」订阅入口角标
    expect(wrapper.get('[data-test="tab-SPECIES-CAT"]').text()).toContain('关注频道')
    // 默认落在推荐频道：调用 feedRecommend，渲染 PostCard 并带「推荐·探索」标记
    expect(hallApi.feedRecommend).toHaveBeenCalled()
    expect(wrapper.text()).toContain('今天天气超好')
    expect(wrapper.text()).toContain('糯米')
    expect(wrapper.get('[data-test="post-badge"]').text()).toBe('推荐·探索')
  })

  it('推荐频道账号级：无当前宠物也调用 feedRecommend 并渲染通用推荐', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail()])
    const wrapper = mountView()
    await flushPromises()

    expect(hallApi.feedRecommend).toHaveBeenCalled()
    expect(wrapper.text()).toContain('今天天气超好')
  })

  it('推荐频道空列表显示空态', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([])
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-test="recommend-empty"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('暂无推荐动态')
  })

  it('关注频道：有当前宠物时拉 /feed/follow 并解析作者渲染', async () => {
    vi.mocked(hallApi.feedFollow).mockResolvedValue([postDetail()])
    const wrapper = mountView(CURRENT)
    await flushPromises()

    await wrapper.get('[data-test="tab-FOLLOW"]').trigger('click')
    await flushPromises()

    expect(hallApi.feedFollow).toHaveBeenCalledWith(1)
    expect(petApi.get).toHaveBeenCalledWith(2)
    expect(wrapper.text()).toContain('今天天气超好')
    expect(wrapper.text()).toContain('糯米')
  })

  it('关注频道：无当前宠物时提示且不发请求', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="tab-FOLLOW"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('请先在「我的」里选择当前宠物')
    expect(hallApi.feedFollow).not.toHaveBeenCalled()
  })

  it('类型频道 defaultVisible → 加载 feedByChannel 渲染信息流', async () => {
    vi.mocked(hallApi.feedByChannel).mockResolvedValue([postDetail({ authorPetId: 1 })])
    vi.mocked(petApi.get).mockResolvedValue({ id: 1, nickname: '旺财', species: 'DOG' })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="tab-SPECIES-DOG"]').trigger('click')
    await flushPromises()

    expect(hallApi.feedByChannel).toHaveBeenCalledWith('DOG', undefined)
    expect(wrapper.text()).toContain('今天天气超好')
    expect(wrapper.find('[data-test="subscribe-prompt"]').exists()).toBe(false)
  })

  it('未订阅类型频道显示订阅提示，订阅后加载信息流', async () => {
    vi.mocked(hallApi.subscribe).mockResolvedValue(undefined)
    vi.mocked(hallApi.feedByChannel).mockResolvedValue([postDetail()])
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="tab-SPECIES-CAT"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('你还没有订阅猫猫频道')
    expect(hallApi.feedByChannel).not.toHaveBeenCalled()

    await wrapper.get('[data-test="channel-subscribe"]').trigger('click')
    await flushPromises()

    expect(hallApi.subscribe).toHaveBeenCalledWith('CAT')
    expect(hallApi.feedByChannel).toHaveBeenCalledWith('CAT', undefined)
    expect(wrapper.text()).toContain('今天天气超好')
  })

  it('已订阅类型频道显示取消订阅，取消后回退订阅提示', async () => {
    const channels = DEFAULT_CHANNELS.map((c) =>
      c.species === 'CAT' ? { ...c, subscribed: true } : c,
    )
    vi.mocked(hallApi.channels).mockResolvedValue(channels)
    vi.mocked(hallApi.feedByChannel).mockResolvedValue([postDetail()])
    vi.mocked(hallApi.unsubscribe).mockResolvedValue(undefined)
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="tab-SPECIES-CAT"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="channel-unsubscribe"]').exists()).toBe(true)

    await wrapper.get('[data-test="channel-unsubscribe"]').trigger('click')
    await flushPromises()

    expect(hallApi.unsubscribe).toHaveBeenCalledWith('CAT')
    expect(wrapper.text()).toContain('你还没有订阅猫猫频道')
  })

  it('有当前宠物时推荐/类型频道信息流携带 petId 回填 liked/followed', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail()])
    vi.mocked(hallApi.feedByChannel).mockResolvedValue([postDetail({ authorPetId: 1 })])
    const wrapper = mountView(CURRENT)
    await flushPromises()

    expect(hallApi.feedRecommend).toHaveBeenCalledWith(1)

    await wrapper.get('[data-test="tab-SPECIES-DOG"]').trigger('click')
    await flushPromises()

    expect(hallApi.feedByChannel).toHaveBeenCalledWith('DOG', 1)
  })

  it('卡片点赞调 postApi.like 并按返回更新计数', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail()])
    vi.mocked(postApi.like).mockResolvedValue({ liked: true, likeCount: 33 })
    const wrapper = mountView(CURRENT)
    await flushPromises()

    await wrapper.get('[data-test="like"]').trigger('click')
    await flushPromises()

    expect(postApi.like).toHaveBeenCalledWith(5, 1)
    expect(wrapper.get('[data-test="like"]').text()).toContain('33')
  })

  it('无当前宠物时点赞弹提示且不发请求', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail()])
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="like"]').trigger('click')
    await flushPromises()

    expect(feedback.warning).toHaveBeenCalledWith('请先在「我的」里选择当前宠物')
    expect(postApi.like).not.toHaveBeenCalled()
  })

  it('卡片关注调 followApi.follow 并显示已关注', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail({ followed: false })])
    vi.mocked(followApi.follow).mockResolvedValue({
      id: 1,
      followerPetId: 1,
      followingPetId: 2,
      status: 'FOLLOWING',
    })
    const wrapper = mountView(CURRENT)
    await flushPromises()

    await wrapper.get('[data-test="follow"]').trigger('click')
    await flushPromises()

    expect(followApi.follow).toHaveBeenCalledWith(2, 1)
    expect(wrapper.get('[data-test="follow"]').text()).toBe('已关注')
  })

  it('已关注卡片再点关注调 followApi.unfollow 并恢复「关注」', async () => {
    vi.mocked(hallApi.feedRecommend).mockResolvedValue([postDetail({ followed: true })])
    vi.mocked(followApi.unfollow).mockResolvedValue(undefined)
    const wrapper = mountView(CURRENT)
    await flushPromises()

    await wrapper.get('[data-test="follow"]').trigger('click')
    await flushPromises()

    expect(followApi.unfollow).toHaveBeenCalledWith(2, 1)
    expect(wrapper.get('[data-test="follow"]').text()).toBe('关注')
  })
})
