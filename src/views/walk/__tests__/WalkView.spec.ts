import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { PetSummary, WalkVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }))
vi.mock('@/api/social/walk', () => ({
  walkApi: { list: vi.fn(), signup: vi.fn(), checkin: vi.fn() },
}))
vi.mock('@/api/social/pet', () => ({ petApi: { get: vi.fn() } }))
vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { walkApi } from '@/api/social/walk'
import { petApi } from '@/api/social/pet'
import { feedback } from '@/utils/feedback'
import WalkView from '@/views/walk/WalkView.vue'

const DOG: PetSummary = { id: 1, nickname: '旺财', species: 'DOG', breed: '柯基' }
const CAT: PetSummary = { id: 2, nickname: '糯米', species: 'CAT' }

function walk(partial: Partial<WalkVO> = {}): WalkVO {
  return {
    id: 9,
    initiatorPetId: 1,
    dateTime: '2026-12-28T15:00:00',
    city: '深圳市',
    district: '南山区',
    location: '深圳湾公园',
    note: '周末公园遛狗局',
    maxPets: 5,
    signupCount: 0,
    status: 'RECRUITING',
    ...partial,
  }
}

function mountView(currentPet?: PetSummary) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (currentPet) useCurrentPetStore(pinia).setCurrentPet(currentPet)
  return mount(WalkView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.mocked(walkApi.list).mockResolvedValue([walk(), walk({ id: 10, status: 'SUCCESS' })])
  vi.mocked(petApi.get).mockResolvedValue(DOG)
})

describe('WalkView', () => {
  it('加载并渲染约遛卡片（解析发起宠物）', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(walkApi.list).toHaveBeenCalled()
    expect(petApi.get).toHaveBeenCalledWith(1)
    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.findAll('[data-test="walk-card"]')).toHaveLength(2)
  })

  it('狗当前宠物显示发起邀约入口，非狗/无宠物不显示', async () => {
    const dog = mountView(DOG)
    await flushPromises()
    expect(dog.find('[data-test="walk-create"]').exists()).toBe(true)

    const cat = mountView(CAT)
    await flushPromises()
    expect(cat.find('[data-test="walk-create"]').exists()).toBe(false)

    const none = mountView()
    await flushPromises()
    expect(none.find('[data-test="walk-create"]').exists()).toBe(false)
  })

  it('报名调用 signup(id, petId)', async () => {
    vi.mocked(walkApi.list).mockResolvedValue([walk({ initiatorPetId: 2 })])
    vi.mocked(walkApi.signup).mockResolvedValue({ id: 1, petId: 1, status: 'SIGNED' })
    const wrapper = mountView(DOG)
    await flushPromises()

    await wrapper.get('[data-test="signup"]').trigger('click')
    await flushPromises()

    expect(walkApi.signup).toHaveBeenCalledWith(9, 1)
  })

  it('签到窗口外提示且不调 checkin', async () => {
    vi.mocked(walkApi.list).mockResolvedValue([
      walk({ id: 10, status: 'SUCCESS', dateTime: '2099-01-01T15:00:00' }),
    ])
    const wrapper = mountView(DOG)
    await flushPromises()

    await wrapper.get('[data-test="checkin"]').trigger('click')
    await flushPromises()

    expect(walkApi.checkin).not.toHaveBeenCalled()
    expect(feedback.warning).toHaveBeenCalledWith('不在签到窗口内')
  })

  it('位置筛选只显示匹配区域卡片', async () => {
    vi.mocked(walkApi.list).mockResolvedValue([
      walk({ id: 9, city: '深圳市', district: '南山区' }),
      walk({ id: 10, city: '广州市', district: '天河区', location: '珠江公园' }),
    ])
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.findAll('[data-test="walk-card"]')).toHaveLength(2)

    const selects = wrapper.findAllComponents({ name: 'ElSelect' })
    await selects[0].vm.$emit('update:modelValue', '深圳市 · 南山区')
    await flushPromises()

    expect(wrapper.findAll('[data-test="walk-card"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('深圳湾公园')
  })

  it('时间筛选「今天」只显示今天活动', async () => {
    const now = new Date()
    const pad = (n: number): string => String(n).padStart(2, '0')
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T15:00:00`
    vi.mocked(walkApi.list).mockResolvedValue([
      walk({ id: 9, dateTime: todayStr }),
      walk({ id: 10, dateTime: '2099-01-01T15:00:00', location: '珠江公园' }),
    ])
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.findAll('[data-test="walk-card"]')).toHaveLength(2)

    const selects = wrapper.findAllComponents({ name: 'ElSelect' })
    await selects[1].vm.$emit('update:modelValue', 'TODAY')
    await flushPromises()

    expect(wrapper.findAll('[data-test="walk-card"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('深圳湾公园')
  })

  it('详情跳转 /walk/:id', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="detail"]').trigger('click')
    expect(routerPush).toHaveBeenCalledWith('/walk/9')
  })
})
