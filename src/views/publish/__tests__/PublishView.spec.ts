import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import i18n from '@/plugins/i18n'
import type { PetSummary } from '@/api/types/social'

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({}),
}))

vi.mock('@/api/social/post', () => ({ postApi: { create: vi.fn() } }))
vi.mock('@/api/social/common', () => ({ uploadImage: vi.fn() }))
vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { postApi } from '@/api/social/post'
import { feedback } from '@/utils/feedback'
import { useCurrentPetStore } from '@/stores/currentPet'
import PublishView from '@/views/publish/PublishView.vue'

const PET: PetSummary = { id: 1, nickname: '旺财', species: 'DOG', breed: '柯基' }

function mountView(withPet = true) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const currentPet = useCurrentPetStore()
  if (withPet) currentPet.setCurrentPet(PET)
  else currentPet.clearCurrentPet()
  return mount(PublishView, { global: { plugins: [i18n, pinia] } })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('PublishView', () => {
  it('渲染当前宠物、文字框、可见性与发布/取消按钮', () => {
    const wrapper = mountView()

    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.find('[data-test="post-text"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="visibility"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="post-publish"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="post-cancel"]').exists()).toBe(true)
  })

  it('文字照片皆空点发布 → 提示且不调 create', async () => {
    const wrapper = mountView()

    await wrapper.get('[data-test="post-publish"]').trigger('click')
    await flushPromises()

    expect(feedback.warning).toHaveBeenCalledWith('请填写内容或添加照片')
    expect(postApi.create).not.toHaveBeenCalled()
  })

  it('填文字发布 → create 带当前宠物与默认可见性并跳 /hall', async () => {
    vi.mocked(postApi.create).mockResolvedValue({} as never)
    const wrapper = mountView()

    await wrapper.get('textarea').setValue('今天天气好')
    await wrapper.get('[data-test="post-publish"]').trigger('click')
    await flushPromises()

    expect(postApi.create).toHaveBeenCalledWith({
      petId: 1,
      text: '今天天气好',
      photos: [],
      visibility: 'PUBLIC',
    })
    expect(routerPush).toHaveBeenCalledWith('/hall')
  })

  it('无当前宠物时提示选择宠物并隐藏发布表单', () => {
    const wrapper = mountView(false)

    expect(wrapper.text()).toContain('请先在「我的」里选择当前宠物')
    expect(wrapper.find('[data-test="post-publish"]').exists()).toBe(false)
  })
})
