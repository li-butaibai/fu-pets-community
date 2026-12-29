import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import i18n from '@/plugins/i18n'
import PetCard from '@/components/business/PetCard.vue'
import type { PetSummary } from '@/api/types/social'

const PET: PetSummary = { id: 1, nickname: '糯米', species: 'CAT', breed: '英短' }

const mountCard = (props: Record<string, unknown> = {}) =>
  mount(PetCard, { props: { pet: PET, ...props }, global: { plugins: [i18n] } })

describe('PetCard', () => {
  it('渲染宠物昵称与种类', () => {
    const wrapper = mountCard()
    expect(wrapper.text()).toContain('糯米')
    expect(wrapper.text()).toContain('猫')
  })

  it('点击整卡派发 click 事件', async () => {
    const wrapper = mountCard()
    await wrapper.get('[data-test="pet-card"]').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('current 为 true 时渲染「当前」徽标与高亮样式', () => {
    const wrapper = mountCard({ current: true })
    expect(wrapper.text()).toContain('当前')
    expect(wrapper.classes()).toContain('pet-card--current')
  })

  it('current 缺省时不渲染「当前」徽标', () => {
    const wrapper = mountCard()
    expect(wrapper.text()).not.toContain('当前')
    expect(wrapper.classes()).not.toContain('pet-card--current')
  })
})
