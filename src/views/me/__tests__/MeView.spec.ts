import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { PetSummary } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }))

vi.mock('@/api/social/pet', () => ({ petApi: { listMine: vi.fn() } }))

vi.mock('@/api/social/follow', () => ({
  followApi: { following: vi.fn(), followers: vi.fn() },
}))

import { petApi } from '@/api/social/pet'
import { followApi } from '@/api/social/follow'
import MeView from '@/views/me/MeView.vue'

const CURRENT_PET: PetSummary = { id: 1, nickname: '旺财', species: 'DOG', breed: '柯基' }

function pet(id: number, nickname: string): PetSummary {
  return { id, nickname, species: 'DOG' }
}

function mountWithCurrentPet() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useCurrentPetStore(pinia).setCurrentPet(CURRENT_PET)
  return mount(MeView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('MeView 我的关注/粉丝入口', () => {
  it('有当前宠物时显示「我的关注/我的粉丝」并带计数', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.following).mockResolvedValue([pet(11, '小白'), pet(12, '豆豆')])
    vi.mocked(followApi.followers).mockResolvedValue([pet(21, '粉丝甲')])

    const wrapper = mountWithCurrentPet()
    await flushPromises()

    expect(wrapper.get('[data-test="my-following"]').text()).toContain('我的关注')
    expect(wrapper.get('[data-test="my-following"]').text()).toContain('2')
    expect(wrapper.get('[data-test="my-followers"]').text()).toContain('我的粉丝')
    expect(wrapper.get('[data-test="my-followers"]').text()).toContain('1')
  })

  it('点击「我的关注」跳 /me/following', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue([])
    vi.mocked(followApi.following).mockResolvedValue([])
    vi.mocked(followApi.followers).mockResolvedValue([])

    const wrapper = mountWithCurrentPet()
    await flushPromises()

    await wrapper.get('[data-test="my-following"]').trigger('click')
    expect(routerPush).toHaveBeenCalledWith('/me/following')
  })
})
