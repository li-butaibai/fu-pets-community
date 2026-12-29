import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import type { PetVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }))
vi.mock('@/api/social/pet', () => ({ petApi: { listMine: vi.fn() } }))
vi.mock('@/api/social/walk', () => ({ walkApi: { create: vi.fn() } }))
vi.mock('@/api/region', () => ({ regionApi: { list: vi.fn() } }))
vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { petApi } from '@/api/social/pet'
import { walkApi } from '@/api/social/walk'
import { regionApi } from '@/api/region'
import { feedback } from '@/utils/feedback'
import WalkCreateView from '@/views/walk/WalkCreateView.vue'

const DOG: PetVO = { id: 1, nickname: '旺财', species: 'DOG', breed: '柯基' }
const CAT: PetVO = { id: 2, nickname: '糯米', species: 'CAT' }

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(WalkCreateView, { global: { plugins: [i18n, pinia] } })
}

/** 按模板里 el-select 的顺序取 select 组件：发起宠物 / 城市 / 区域。 */
function selects(wrapper: VueWrapper) {
  return wrapper.findAllComponents({ name: 'ElSelect' })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(regionApi.list).mockImplementation(async (parentCode?: string) => {
    if (!parentCode) return [{ code: '440000', name: '广东省' }]
    if (parentCode === '440000') return [{ code: '440300', name: '深圳市' }]
    if (parentCode === '440300') return [{ code: '440305', name: '南山区' }]
    return []
  })
})

describe('WalkCreateView', () => {
  it('无狗宠物时提示仅狗可发起，不渲染表单', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue([CAT])
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-test="walk-no-dog"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="walk-submit"]').exists()).toBe(false)
  })

  it('空提交提示「请填写日期时段与地点」且不调 create', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue([DOG])
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="walk-submit"]').trigger('click')
    await flushPromises()

    expect(feedback.warning).toHaveBeenCalledWith('请填写日期时段与地点')
    expect(walkApi.create).not.toHaveBeenCalled()
  })

  it('日期时间用 datetime 选择器并禁用今日之前', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue([DOG])
    const wrapper = mountView()
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'ElDatePicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('type')).toBe('datetime')
    expect(typeof picker.props('disabledDate')).toBe('function')
  })

  it('合法提交调 create 并跳 /walk（发起宠物仅狗自动选中）', async () => {
    vi.mocked(petApi.listMine).mockResolvedValue([DOG, CAT])
    vi.mocked(walkApi.create).mockResolvedValue({ id: 99 } as never)
    const wrapper = mountView()
    await flushPromises()

    // 日期时间选择器：emits value-format 后的字符串
    await wrapper
      .findComponent({ name: 'ElDatePicker' })
      .vm.$emit('update:modelValue', '2026-12-29T15:00:00')
    await wrapper.get('[data-test="walk-location"]').setValue('深圳湾公园')

    const sels = selects(wrapper)
    // 城市（index 1）：update:modelValue + change 触发区域级联
    await sels[1].vm.$emit('update:modelValue', '深圳市')
    await sels[1].vm.$emit('change', '深圳市')
    await flushPromises()
    // 区域（index 2）
    await sels[2].vm.$emit('update:modelValue', '南山区')

    await wrapper.get('[data-test="walk-submit"]').trigger('click')
    await flushPromises()

    expect(walkApi.create).toHaveBeenCalledWith({
      petId: 1,
      dateTime: '2026-12-29T15:00:00',
      city: '深圳市',
      district: '南山区',
      location: '深圳湾公园',
    })
    expect(routerPush).toHaveBeenCalledWith('/walk')
  })
})
