import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import type { BreedVO } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({ name: 'PetNew', params: {} }),
}))

vi.mock('@/api/social/pet', () => ({
  petApi: { get: vi.fn(), create: vi.fn(), update: vi.fn() },
}))

vi.mock('@/api/social/breed', () => ({
  breedApi: { list: vi.fn() },
}))

vi.mock('@/api/social/common', () => ({ uploadImage: vi.fn() }))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { breedApi } from '@/api/social/breed'
import PetFormView from '@/views/pet/PetFormView.vue'

function breed(partial: Partial<BreedVO> = {}): BreedVO {
  return { id: 1, species: 'DOG', name: '威尔士柯基犬', alias: '柯基', ...partial }
}

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(PetFormView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(breedApi.list).mockResolvedValue([
    breed(),
    breed({ id: 2, name: '贵宾犬', alias: '泰迪、贵妇犬' }),
  ])
})

describe('PetFormView 品种级联下拉', () => {
  it('种类下拉渲染 10 项（无 OTHER）', () => {
    const wrapper = mountView()
    const speciesSelect = wrapper.findAllComponents({ name: 'ElSelect' })[0]
    const options = speciesSelect.findAllComponents({ name: 'ElOption' })
    expect(options.length).toBe(10)
    expect(options.map((option) => option.props('label'))).toEqual([
      '犬',
      '猫',
      '鸟',
      '鱼',
      '兔',
      '鼠类',
      '龟',
      '爬宠',
      '两栖',
      '异宠',
    ])
  })

  it('选种类加载品种，切换种类清空品种并重新加载', async () => {
    const wrapper = mountView()
    const speciesSelect = wrapper.findAllComponents({ name: 'ElSelect' })[0]
    const breedSelect = wrapper.findAllComponents({ name: 'ElSelect' })[1]

    await speciesSelect.vm.$emit('update:modelValue', 'DOG')
    await speciesSelect.vm.$emit('change', 'DOG')
    await flushPromises()

    expect(breedApi.list).toHaveBeenCalledWith('DOG')
    const breedOptions = breedSelect.findAllComponents({ name: 'ElOption' })
    expect(breedOptions.length).toBe(2)
    expect(breedOptions[0].props('label')).toBe('威尔士柯基犬（柯基）')

    await breedSelect.vm.$emit('update:modelValue', '威尔士柯基犬')

    vi.mocked(breedApi.list).mockResolvedValue([
      breed({ id: 3, species: 'CAT', name: '英国短毛猫', alias: '英短' }),
    ])
    await speciesSelect.vm.$emit('update:modelValue', 'CAT')
    await speciesSelect.vm.$emit('change', 'CAT')
    await flushPromises()

    expect(breedApi.list).toHaveBeenLastCalledWith('CAT')
    expect(breedSelect.props('modelValue')).toBe('')
    expect(breedSelect.findAllComponents({ name: 'ElOption' }).length).toBe(1)
  })

  it('品种下拉可清空（允许未填）', () => {
    const wrapper = mountView()
    const breedSelect = wrapper.findAllComponents({ name: 'ElSelect' })[1]
    expect(breedSelect.props('clearable')).toBe(true)
  })
})

describe('PetFormView 生日选择', () => {
  it('渲染生日日期选择器且不再渲染年龄数字/单位输入', () => {
    const wrapper = mountView()
    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(true)
    expect(wrapper.find('[data-test="pet-age-unit"]').exists()).toBe(false)
  })
})
