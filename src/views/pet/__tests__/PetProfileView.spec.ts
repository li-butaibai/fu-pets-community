import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { FollowResult, PetSummary, PetVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({ params: { id: '5' } }),
}))

vi.mock('@/api/social/pet', () => ({
  petApi: {
    get: vi.fn(),
    listMine: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    switchCurrent: vi.fn(),
  },
}))

vi.mock('@/api/social/follow', () => ({
  followApi: { follow: vi.fn(), unfollow: vi.fn(), following: vi.fn(), followStatus: vi.fn() },
}))

vi.mock('@/api/social/moderation', () => ({
  moderationApi: { block: vi.fn(), unblock: vi.fn(), report: vi.fn() },
}))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn(), confirm: vi.fn() },
}))

import { petApi } from '@/api/social/pet'
import { followApi } from '@/api/social/follow'
import { moderationApi } from '@/api/social/moderation'
import { feedback } from '@/utils/feedback'
import PetProfileView from '@/views/pet/PetProfileView.vue'

const CURRENT_PET: PetSummary = {
  id: 1,
  nickname: '旺财',
  species: 'DOG',
  breed: '柯基',
  avatarUrl: '/default-pet.png',
}

function targetPet(): PetVO {
  return { id: 5, nickname: '别人家', species: 'CAT', breed: '英短', avatarUrl: '/default-pet.png' }
}

function followResult(status: FollowResult['status']): FollowResult {
  return { id: 9, followerPetId: 1, followingPetId: 5, status }
}

function mountView(withCurrentPet: boolean) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (withCurrentPet) useCurrentPetStore(pinia).setCurrentPet(CURRENT_PET)
  const wrapper = mount(PetProfileView, { global: { plugins: [i18n, pinia] } })
  return wrapper
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('PetProfileView 关注按钮', () => {
  it('未关注点「关注」调 follow 并显示「已关注」', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'NONE' })
    vi.mocked(followApi.follow).mockResolvedValue(followResult('FOLLOWING'))

    const wrapper = mountView(true)
    await flushPromises()

    const btn = wrapper.get('[data-test="follow"]')
    expect(btn.text()).toBe('关注')
    await btn.trigger('click')
    await flushPromises()

    expect(followApi.follow).toHaveBeenCalledWith(5, 1)
    expect(wrapper.get('[data-test="follow"]').text()).toBe('已关注')
  })

  it('已关注点「已关注」调 unfollow 并回到「关注」', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'FOLLOWING' })
    vi.mocked(followApi.unfollow).mockResolvedValue(undefined)

    const wrapper = mountView(true)
    await flushPromises()

    const btn = wrapper.get('[data-test="follow"]')
    expect(btn.text()).toBe('已关注')
    await btn.trigger('click')
    await flushPromises()

    expect(followApi.unfollow).toHaveBeenCalledWith(5, 1)
    expect(wrapper.get('[data-test="follow"]').text()).toBe('关注')
  })

  it('需审核目标点「关注」返回 PENDING → 显示「已申请」且禁用', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'NONE' })
    vi.mocked(followApi.follow).mockResolvedValue(followResult('PENDING'))

    const wrapper = mountView(true)
    await flushPromises()

    await wrapper.get('[data-test="follow"]').trigger('click')
    await flushPromises()

    const btn = wrapper.get('[data-test="follow"]')
    expect(btn.text()).toBe('已申请')
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('关注状态为 PENDING 时刷新后仍显示「已申请」', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'PENDING' })

    const wrapper = mountView(true)
    await flushPromises()

    const btn = wrapper.get('[data-test="follow"]')
    expect(btn.text()).toBe('已申请')
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('关注状态为 REJECTED 时回落「关注」入口', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'REJECTED' })

    const wrapper = mountView(true)
    await flushPromises()

    expect(wrapper.get('[data-test="follow"]').text()).toBe('关注')
  })

  it('无当前宠物点「关注」→ 提示且不调 follow', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])

    const wrapper = mountView(false)
    await flushPromises()

    await wrapper.get('[data-test="follow"]').trigger('click')
    await flushPromises()

    expect(feedback.warning).toHaveBeenCalledWith('请先在「我的」里选择当前宠物')
    expect(followApi.follow).not.toHaveBeenCalled()
  })
})

describe('PetProfileView 举报', () => {
  it('他人视角显示举报入口，选原因提交调用 report(PET)', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'NONE' })
    vi.mocked(moderationApi.report).mockResolvedValue(undefined)

    const wrapper = mountView(true)
    await flushPromises()

    expect(wrapper.find('[data-test="report"]').exists()).toBe(true)

    await wrapper.get('[data-test="report"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-test="report-reason-spam"] input').setValue(true)
    await flushPromises()
    await wrapper.get('[data-test="report-submit"]').trigger('click')
    await flushPromises()

    expect(moderationApi.report).toHaveBeenCalledWith({
      targetType: 'PET',
      targetId: 5,
      reason: '垃圾广告',
    })
  })

  it('主人视角不显示举报入口', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([targetPet()])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'NONE' })

    const wrapper = mountView(true)
    await flushPromises()

    expect(wrapper.find('[data-test="report"]').exists()).toBe(false)
  })
})

describe('PetProfileView 年龄推导', () => {
  it('由生日推导年龄文本并展示在 meta', async () => {
    vi.mocked(petApi.get).mockResolvedValue({ ...targetPet(), birthday: '2023-06-15' })
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'NONE' })

    const wrapper = mountView(true)
    await flushPromises()

    expect(wrapper.find('.profile__meta').exists()).toBe(true)
    expect(wrapper.find('.profile__meta').text()).toMatch(/岁|个月/)
  })

  it('无生日时不展示年龄', async () => {
    vi.mocked(petApi.get).mockResolvedValue(targetPet())
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.followStatus).mockResolvedValue({ status: 'NONE' })

    const wrapper = mountView(true)
    await flushPromises()

    expect(wrapper.find('.profile__meta').exists()).toBe(false)
  })
})
