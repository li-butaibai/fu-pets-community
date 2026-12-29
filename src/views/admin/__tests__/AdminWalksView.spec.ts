import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '@/plugins/i18n'
import type { AdminWalkVO } from '@/api/types/social'
import type { UserVO } from '@/api/types/user'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }))
vi.mock('@/api/social/admin', () => ({
  adminApi: { listPets: vi.fn(), listWalks: vi.fn() },
}))
vi.mock('@/api/user', () => ({ userApi: { get: vi.fn() } }))

import { adminApi } from '@/api/social/admin'
import { userApi } from '@/api/user'
import AdminWalksView from '@/views/admin/AdminWalksView.vue'

function walk(partial: Partial<AdminWalkVO> = {}): AdminWalkVO {
  return {
    id: 1,
    initiatorPetId: 1,
    initiatorOwnerId: 1,
    dateTime: '2099-01-01T15:00:00',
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

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(AdminWalksView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(adminApi.listWalks).mockResolvedValue([
    walk(),
    walk({ id: 2, initiatorOwnerId: 2, status: 'SUCCESS' }),
  ])
  vi.mocked(userApi.get).mockResolvedValue({
    id: 1,
    username: 'zwli',
    phone: '13800000000',
  } as unknown as UserVO)
})

describe('AdminWalksView', () => {
  it('加载渲染约遛列表，并经 userApi.get 解析发起人', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(adminApi.listWalks).toHaveBeenCalled()
    expect(userApi.get).toHaveBeenCalledWith(1)
    expect(userApi.get).toHaveBeenCalledWith(2)
    expect(wrapper.text()).toContain('zwli / 13800000000')
    expect(wrapper.text()).toContain('周末公园遛狗局')
    expect(wrapper.text()).toContain('深圳市南山区')
    expect(wrapper.text()).toContain('招募中')
  })

  it('检索+发起人/区域/状态/时间筛选：点检索把参数传给 listWalks', async () => {
    const wrapper = mountView()
    await flushPromises()
    vi.mocked(adminApi.listWalks).mockClear()

    const inputs = wrapper.findAllComponents({ name: 'ElInput' })
    await inputs[0].vm.$emit('update:modelValue', 'zwli') // keyword
    await inputs[1].vm.$emit('update:modelValue', 'lisi') // initiator
    await inputs[2].vm.$emit('update:modelValue', '深圳') // region
    const selects = wrapper.findAllComponents({ name: 'ElSelect' })
    await selects[0].vm.$emit('update:modelValue', 'RECRUITING') // status
    await wrapper
      .findComponent({ name: 'ElDatePicker' })
      .vm.$emit('update:modelValue', ['2026-01-01T00:00:00', '2026-02-01T00:00:00'])

    await wrapper.get('[data-test="admin-walks-submit"]').trigger('click')
    await flushPromises()

    expect(adminApi.listWalks).toHaveBeenLastCalledWith({
      keyword: 'zwli',
      initiator: 'lisi',
      region: '深圳',
      status: 'RECRUITING',
      from: '2026-01-01T00:00:00',
      to: '2026-02-01T00:00:00',
    })
  })

  it('发起人解析失败降级 宠物#id，列表不中断', async () => {
    vi.mocked(userApi.get).mockRejectedValue(new Error('x'))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('宠物#1')
    expect(wrapper.text()).toContain('周末公园遛狗局')
    expect(wrapper.findAll('[data-test="admin-walks-row"]')).toHaveLength(2)
  })

  it('详情跳转 /walk/:id', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="admin-walks-detail"]').trigger('click')
    expect(routerPush).toHaveBeenCalledWith('/walk/1')
  })
})
