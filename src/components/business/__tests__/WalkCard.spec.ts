import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { useCurrentPetStore } from '@/stores/currentPet'
import WalkCard from '@/components/business/WalkCard.vue'
import type { PetSummary, WalkVO } from '@/api/types/social'

const INITIATOR: PetSummary = { id: 2, nickname: '旺财', species: 'DOG', breed: '柯基' }
const OTHER: PetSummary = { id: 1, nickname: '糯米', species: 'CAT' }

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

function mountCard(walk: WalkVO, currentPet?: PetSummary) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (currentPet) useCurrentPetStore(pinia).setCurrentPet(currentPet)
  return mount(WalkCard, {
    props: { walk, initiatorPet: INITIATOR },
    global: { plugins: [pinia] },
  })
}

describe('WalkCard', () => {
  it('渲染发起宠物与状态徽标', () => {
    const wrapper = mountCard(RECRUITING)
    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.text()).toContain('柯基')
    expect(wrapper.text()).toContain('招募中')
  })

  it('招募中非发起人显示「想参加」，发起人不显示', () => {
    const other = mountCard(RECRUITING, OTHER)
    expect(other.find('[data-test="signup"]').exists()).toBe(true)
    expect(other.find('[data-test="checkin"]').exists()).toBe(false)

    const initiator = mountCard(RECRUITING, INITIATOR)
    expect(initiator.find('[data-test="signup"]').exists()).toBe(false)
    expect(initiator.find('[data-test="checkin"]').exists()).toBe(false)
  })

  it('组局成功发起人显示「签到」，非发起人不显示', () => {
    const initiator = mountCard(SUCCESS, INITIATOR)
    expect(initiator.find('[data-test="checkin"]').exists()).toBe(true)
    expect(initiator.find('[data-test="signup"]').exists()).toBe(false)

    const other = mountCard(SUCCESS, OTHER)
    expect(other.find('[data-test="checkin"]').exists()).toBe(false)
    expect(other.find('[data-test="signup"]').exists()).toBe(false)
  })

  it('报名/签到/详情派发对应事件', async () => {
    const wrapper = mountCard(RECRUITING, OTHER)
    await wrapper.get('[data-test="signup"]').trigger('click')
    await wrapper.get('[data-test="detail"]').trigger('click')
    expect(wrapper.emitted('signup')).toHaveLength(1)
    expect(wrapper.emitted('detail')).toHaveLength(1)

    const success = mountCard(SUCCESS, INITIATOR)
    await success.get('[data-test="checkin"]').trigger('click')
    expect(success.emitted('checkin')).toHaveLength(1)
  })
})
