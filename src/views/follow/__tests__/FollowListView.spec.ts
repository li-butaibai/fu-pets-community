import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { PetSummary } from '@/api/types/social'

vi.mock('@/api/social/follow', () => ({
  followApi: { following: vi.fn(), followers: vi.fn(), unfollow: vi.fn() },
}))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { followApi } from '@/api/social/follow'
import FollowListView from '@/views/follow/FollowListView.vue'

const CURRENT_PET: PetSummary = { id: 1, nickname: '旺财', species: 'DOG' }

function pet(id: number, nickname: string): PetSummary {
  return { id, nickname, species: 'DOG' }
}

function mountView(mode: 'following' | 'followers', withCurrentPet: boolean) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (withCurrentPet) useCurrentPetStore(pinia).setCurrentPet(CURRENT_PET)
  return mount(FollowListView, { props: { mode }, global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('FollowListView', () => {
  it('关注列表渲染当前宠物关注列表，每项「已关注」可取消', async () => {
    vi.mocked(followApi.following).mockResolvedValue([pet(11, '小白'), pet(12, '豆豆')])
    vi.mocked(followApi.unfollow).mockResolvedValue(undefined)

    const wrapper = mountView('following', true)
    await flushPromises()

    expect(wrapper.text()).toContain('小白')
    expect(wrapper.text()).toContain('豆豆')
    const buttons = wrapper.findAll('[data-test="unfollow"]')
    expect(buttons).toHaveLength(2)

    await buttons[0].trigger('click')
    await flushPromises()

    expect(followApi.unfollow).toHaveBeenCalledWith(11, 1)
    expect(wrapper.text()).not.toContain('小白')
    expect(wrapper.findAll('[data-test="unfollow"]')).toHaveLength(1)
  })

  it('粉丝列表渲染粉丝且不带取消按钮', async () => {
    vi.mocked(followApi.followers).mockResolvedValue([pet(21, '粉丝甲'), pet(22, '粉丝乙')])

    const wrapper = mountView('followers', true)
    await flushPromises()

    expect(wrapper.text()).toContain('粉丝甲')
    expect(wrapper.text()).toContain('粉丝乙')
    expect(wrapper.findAll('[data-test="unfollow"]')).toHaveLength(0)
  })

  it('无当前宠物时提示且不请求列表', async () => {
    const wrapper = mountView('following', false)
    await flushPromises()

    expect(wrapper.text()).toContain('请先在「我的」里选择当前宠物')
    expect(followApi.following).not.toHaveBeenCalled()
  })
})
