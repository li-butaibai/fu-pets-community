import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Icon } from '@iconify/vue'
import AppIcon from '@/components/common/AppIcon.vue'

describe('AppIcon', () => {
  it('renders the underlying Icon and forwards the icon name', () => {
    const wrapper = mount(AppIcon, { props: { name: 'mdi:home' } })
    const icon = wrapper.findComponent(Icon)
    expect(icon.exists()).toBe(true)
    expect(icon.props('icon')).toBe('mdi:home')
  })
})
