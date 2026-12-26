import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUserStore } from '@/stores/user'
import { usePermission } from '@/composables/usePermission'

describe('usePermission', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const userStore = useUserStore()
    userStore.roles = ['admin']
    userStore.permissions = ['item:read', 'item:create']
  })

  it('checks a single role', () => {
    const { hasRole } = usePermission()
    expect(hasRole('admin')).toBe(true)
    expect(hasRole('guest')).toBe(false)
  })

  it('checks a permission code', () => {
    const { hasPermission } = usePermission()
    expect(hasPermission('item:read')).toBe(true)
    expect(hasPermission('item:delete')).toBe(false)
  })

  it('checks multiple permission codes', () => {
    const { hasPermission } = usePermission()
    expect(hasPermission(['item:read', 'item:create'])).toBe(true)
    expect(hasPermission(['item:read', 'item:delete'])).toBe(true)
    expect(hasPermission(['item:delete', 'item:update'])).toBe(false)
  })
})
