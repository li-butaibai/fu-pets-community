import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WalkCard from '@/components/business/WalkCard.vue'
import type { WalkVO } from '@/api/types/social'

const RECRUITING: WalkVO = {
  id: 1,
  initiatorPet: { id: 2, nickname: '旺财', species: 'DOG', breed: '柯基' },
  dateTime: '2026-12-28T15:00:00Z',
  city: '深圳',
  location: '深圳湾公园',
  maxPets: 5,
  signedCount: 3,
  status: 'RECRUITING',
}

const SUCCESS: WalkVO = { ...RECRUITING, id: 2, status: 'SUCCESS' }

describe('WalkCard', () => {
  it('渲染发起宠物与状态徽标', () => {
    const wrapper = mount(WalkCard, { props: { walk: RECRUITING } })
    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.text()).toContain('招募中')
  })

  it('招募中显示「想参加」，组局成功显示「签到」', () => {
    const recruiting = mount(WalkCard, { props: { walk: RECRUITING } })
    expect(recruiting.find('[data-test="signup"]').exists()).toBe(true)
    expect(recruiting.find('[data-test="checkin"]').exists()).toBe(false)

    const success = mount(WalkCard, { props: { walk: SUCCESS } })
    expect(success.find('[data-test="checkin"]').exists()).toBe(true)
    expect(success.find('[data-test="signup"]').exists()).toBe(false)
  })

  it('报名/详情派发对应事件', async () => {
    const wrapper = mount(WalkCard, { props: { walk: RECRUITING } })
    await wrapper.get('[data-test="signup"]').trigger('click')
    await wrapper.get('[data-test="detail"]').trigger('click')

    expect(wrapper.emitted('signup')).toHaveLength(1)
    expect(wrapper.emitted('detail')).toHaveLength(1)
  })
})
