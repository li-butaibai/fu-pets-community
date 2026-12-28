import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PetCard from '@/components/business/PetCard.vue'
import type { PetSummary } from '@/api/types/social'

const PET: PetSummary = { id: 1, nickname: '糯米', species: 'CAT', breed: '英短' }

describe('PetCard', () => {
  it('渲染宠物昵称与种类', () => {
    const wrapper = mount(PetCard, { props: { pet: PET } })
    expect(wrapper.text()).toContain('糯米')
    expect(wrapper.text()).toContain('猫')
  })

  it('点击整卡派发 click 事件', async () => {
    const wrapper = mount(PetCard, { props: { pet: PET } })
    await wrapper.get('[data-test="pet-card"]').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
