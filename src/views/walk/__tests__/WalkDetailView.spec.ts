import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { PetSummary, WalkMessageVO, WalkSignupVO, WalkVO } from '@/api/types/social'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: { id: '9' } }),
}))

vi.mock('@/api/social/walk', () => ({
  walkApi: {
    get: vi.fn(),
    signup: vi.fn(),
    checkin: vi.fn(),
    withdrawSignup: vi.fn(),
    cancel: vi.fn(),
    confirmSignup: vi.fn(),
    message: vi.fn(),
  },
}))
vi.mock('@/api/social/pet', () => ({ petApi: { get: vi.fn() } }))
vi.mock('@/api/social/moderation', () => ({ moderationApi: { report: vi.fn() } }))
vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { walkApi } from '@/api/social/walk'
import { petApi } from '@/api/social/pet'
import { moderationApi } from '@/api/social/moderation'
import { feedback } from '@/utils/feedback'
import WalkDetailView from '@/views/walk/WalkDetailView.vue'

const PETS: Record<number, PetSummary> = {
  1: { id: 1, nickname: '旺财', species: 'DOG', breed: '柯基' },
  2: { id: 2, nickname: '糯米', species: 'CAT' },
  3: { id: 3, nickname: '球球', species: 'DOG', breed: '泰迪' },
}

function localDateTime(offsetMs: number): string {
  const d = new Date(Date.now() + offsetMs)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function signup(id: number, petId: number, status: WalkSignupVO['status']): WalkSignupVO {
  return { id, petId, status }
}

function message(id: number, petId: number, content: string): WalkMessageVO {
  return { id, petId, content, createdAt: '2026-12-28T14:00:00' }
}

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
    signups: [],
    messages: [],
    checkedInPetIds: [],
    ...partial,
  }
}

function mountView(currentPet?: PetSummary) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (currentPet) useCurrentPetStore(pinia).setCurrentPet(currentPet)
  return mount(WalkDetailView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.mocked(petApi.get).mockImplementation(async (id: number) => {
    return PETS[id] ?? { id, nickname: `宠物${id}`, species: 'DOG' }
  })
})

describe('WalkDetailView', () => {
  it('加载详情渲染邀约信息与留言', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(
      walk({
        status: 'RECRUITING',
        messages: [message(1, 2, '几点集合？')],
      }),
    )
    const wrapper = mountView(PETS[3])
    await flushPromises()

    expect(walkApi.get).toHaveBeenCalledWith(9)
    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.text()).toContain('招募中')
    expect(wrapper.text()).toContain('几点集合？')
    expect(wrapper.text()).toContain('糯米')
  })

  it('招募中非发起人显示报名，报名调 signup(id, petId)', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(walk({ status: 'RECRUITING' }))
    const wrapper = mountView(PETS[3])
    await flushPromises()

    await wrapper.get('[data-test="walk-signup"]').trigger('click')
    await flushPromises()

    expect(walkApi.signup).toHaveBeenCalledWith(9, 3)
  })

  it('组局成功且参与者窗口内可签到，签到调 checkin(id, petId)', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(
      walk({
        status: 'SUCCESS',
        dateTime: localDateTime(30 * 60_000),
        signups: [signup(5, 3, 'CONFIRMED')],
        signupCount: 1,
      }),
    )
    const wrapper = mountView(PETS[3])
    await flushPromises()

    expect(wrapper.find('[data-test="walk-checkin"]').exists()).toBe(true)
    await wrapper.get('[data-test="walk-checkin"]').trigger('click')
    await flushPromises()

    expect(walkApi.checkin).toHaveBeenCalledWith(9, 3)
  })

  it('组局成功但窗口外点签到 → 提示且不调 checkin', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(
      walk({
        status: 'SUCCESS',
        dateTime: '2099-01-01T15:00:00',
        signups: [signup(5, 3, 'CONFIRMED')],
        signupCount: 1,
      }),
    )
    const wrapper = mountView(PETS[3])
    await flushPromises()

    await wrapper.get('[data-test="walk-checkin"]').trigger('click')
    await flushPromises()

    expect(walkApi.checkin).not.toHaveBeenCalled()
    expect(feedback.warning).toHaveBeenCalledWith('不在签到窗口内')
  })

  it('发起人待确认态对 SIGNED 报名显示确认，确认调 confirmSignup', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(
      walk({
        status: 'PENDING_CONFIRM',
        signups: [signup(5, 3, 'SIGNED')],
        signupCount: 1,
      }),
    )
    const wrapper = mountView(PETS[1])
    await flushPromises()

    await wrapper.get('[data-test="walk-confirm-5"]').trigger('click')
    await flushPromises()

    expect(walkApi.confirmSignup).toHaveBeenCalledWith(9, 5)
  })

  it('参与者可撤回，撤回调 withdrawSignup(id, signupId)', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(
      walk({
        status: 'PENDING_CONFIRM',
        signups: [signup(5, 3, 'SIGNED')],
        signupCount: 1,
      }),
    )
    const wrapper = mountView(PETS[3])
    await flushPromises()

    await wrapper.get('[data-test="walk-withdraw"]').trigger('click')
    await flushPromises()

    expect(walkApi.withdrawSignup).toHaveBeenCalledWith(9, 5)
  })

  it('发起人可取消，取消调 cancel(id)', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(walk({ status: 'RECRUITING' }))
    const wrapper = mountView(PETS[1])
    await flushPromises()

    await wrapper.get('[data-test="walk-cancel"]').trigger('click')
    await flushPromises()

    expect(walkApi.cancel).toHaveBeenCalledWith(9)
  })

  it('登录用户发留言 → message(id, {petId, content}) 并追加', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(walk({ status: 'RECRUITING' }))
    vi.mocked(walkApi.message).mockResolvedValue(message(2, 3, '公园东门见～'))
    const wrapper = mountView(PETS[3])
    await flushPromises()

    await wrapper.get('[data-test="walk-message-input"]').setValue('公园东门见～')
    await wrapper.get('[data-test="walk-message-send"]').trigger('click')
    await flushPromises()

    expect(walkApi.message).toHaveBeenCalledWith(9, { petId: 3, content: '公园东门见～' })
    expect(wrapper.text()).toContain('公园东门见～')
  })

  it('详情页举报 → 选原因提交调用 report(WALK)', async () => {
    vi.mocked(walkApi.get).mockResolvedValue(walk({ status: 'RECRUITING' }))
    vi.mocked(moderationApi.report).mockResolvedValue(undefined)
    const wrapper = mountView(PETS[3])
    await flushPromises()

    expect(wrapper.find('[data-test="report"]').exists()).toBe(true)

    await wrapper.get('[data-test="report"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-test="report-reason-spam"] input').setValue(true)
    await flushPromises()
    await wrapper.get('[data-test="report-submit"]').trigger('click')
    await flushPromises()

    expect(moderationApi.report).toHaveBeenCalledWith({
      targetType: 'WALK',
      targetId: 9,
      reason: '垃圾广告',
    })
  })
})
