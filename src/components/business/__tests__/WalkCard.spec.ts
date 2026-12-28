import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WalkCard from '@/components/business/WalkCard.vue'
import type { PetSummary, WalkVO } from '@/api/types/social'

const INITIATOR: PetSummary = { id: 2, nickname: '旺财', species: 'DOG', breed: '柯基' }

const RECRUITING: WalkVO = {
  id: 1,
  initiatorPetId: 2,
  dateTime: '2026-12-28T15:00:00',
  city: '深圳市',
  district: '南山区',
  location: '深圳湾公园',
  note: '周末公园遛狗局',
  maxPets: 5,
  signupCount: 3,
  status: 'RECRUITING',
}

const SUCCESS: WalkVO = { ...RECRUITING, id: 2, status: 'SUCCESS' }

function mountCard(walk: WalkVO) {
  return mount(WalkCard, { props: { walk, initiatorPet: INITIATOR } })
}

describe('WalkCard', () => {
  it('渲染发起宠物与状态徽标', () => {
    const wrapper = mountCard(RECRUITING)
    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.text()).toContain('柯基')
    expect(wrapper.text()).toContain('招募中')
  })

  it('招募中显示「想参加」，组局成功显示「签到」', () => {
    const recruiting = mountCard(RECRUITING)
    expect(recruiting.find('[data-test="signup"]').exists()).toBe(true)
    expect(recruiting.find('[data-test="checkin"]').exists()).toBe(false)

    const success = mountCard(SUCCESS)
    expect(success.find('[data-test="checkin"]').exists()).toBe(true)
    expect(success.find('[data-test="signup"]').exists()).toBe(false)
  })

  it('报名/签到/详情派发对应事件', async () => {
    const wrapper = mountCard(RECRUITING)
    await wrapper.get('[data-test="signup"]').trigger('click')
    await wrapper.get('[data-test="detail"]').trigger('click')
    expect(wrapper.emitted('signup')).toHaveLength(1)
    expect(wrapper.emitted('detail')).toHaveLength(1)

    const success = mountCard(SUCCESS)
    await success.get('[data-test="checkin"]').trigger('click')
    expect(success.emitted('checkin')).toHaveLength(1)
  })
})
