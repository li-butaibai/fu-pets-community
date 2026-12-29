import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '@/plugins/i18n'
import type { AdminPetVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }))
vi.mock('@/api/social/admin', () => ({
  adminApi: { listPets: vi.fn(), listWalks: vi.fn() },
}))

import { adminApi } from '@/api/social/admin'
import AdminPetsView from '@/views/admin/AdminPetsView.vue'

function pet(partial: Partial<AdminPetVO> = {}): AdminPetVO {
  return {
    id: 1,
    species: 'DOG',
    nickname: '旺财',
    breed: '柯基',
    city: '广东省 深圳市 南山区',
    status: 'NORMAL',
    ownerUsername: 'zwli',
    ownerPhone: '13800000000',
    ...partial,
  }
}

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(AdminPetsView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(adminApi.listPets).mockResolvedValue([
    pet(),
    pet({ id: 2, species: 'CAT', nickname: '糯米', breed: '英短', status: 'OFFLINE' }),
  ])
})

describe('AdminPetsView', () => {
  it('加载渲染宠物列表：主人/种类品种/区域/状态徽标', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(adminApi.listPets).toHaveBeenCalled()
    expect(wrapper.text()).toContain('zwli / 13800000000')
    expect(wrapper.text()).toContain('犬 · 柯基')
    expect(wrapper.text()).toContain('广东省 深圳市 南山区')
    expect(wrapper.text()).toContain('正常')
    expect(wrapper.text()).toContain('已下架')
  })

  it('检索+种类/品种/区域筛选：点检索把参数传给 listPets', async () => {
    const wrapper = mountView()
    await flushPromises()
    vi.mocked(adminApi.listPets).mockClear()

    const inputs = wrapper.findAllComponents({ name: 'ElInput' })
    await inputs[0].vm.$emit('update:modelValue', 'zwli') // ownerKeyword
    await inputs[1].vm.$emit('update:modelValue', '深圳') // region
    await inputs[2].vm.$emit('update:modelValue', '柯基') // breed
    const selects = wrapper.findAllComponents({ name: 'ElSelect' })
    await selects[0].vm.$emit('update:modelValue', 'DOG') // species

    await wrapper.get('[data-test="admin-pets-submit"]').trigger('click')
    await flushPromises()

    expect(adminApi.listPets).toHaveBeenLastCalledWith({
      ownerKeyword: 'zwli',
      region: '深圳',
      breed: '柯基',
      species: 'DOG',
    })
  })

  it('宠物状态徽标：正常 success、已下架 danger', async () => {
    const wrapper = mountView()
    await flushPromises()

    const types = wrapper.findAllComponents({ name: 'ElTag' }).map((tag) => tag.props('type'))
    expect(types).toContain('success')
    expect(types).toContain('danger')
  })

  it('空结果提示「未找到相关记录」', async () => {
    vi.mocked(adminApi.listPets).mockResolvedValue([])
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.get('[data-test="admin-pets-empty"]').text()).toContain('未找到相关记录')
  })

  it('详情跳转 /pets/:id', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('[data-test="admin-pets-detail"]').trigger('click')
    expect(routerPush).toHaveBeenCalledWith('/pets/1')
  })
})
