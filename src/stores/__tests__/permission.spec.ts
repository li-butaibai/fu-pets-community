import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUserStore } from '@/stores/user'
import { usePermissionStore } from '@/stores/permission'

const ADMIN_PERMISSIONS = [
  'user:manage',
  'role:manage',
  'permission:manage',
  'hall:read',
  'walk:read',
  'me:read',
  'admin:pet:read',
  'admin:walk:read',
]

beforeEach(() => {
  setActivePinia(createPinia())
  const userStore = useUserStore()
  userStore.roles = ['admin']
  userStore.permissions = [...ADMIN_PERMISSIONS]
})

describe('permission store · pet-social 菜单过滤', () => {
  it('admin 可见 hall/walk/me 与管理员分组，hidden 路由不进菜单', () => {
    const store = usePermissionStore()
    const menus = store.initRoutes()
    const paths = menus.map((route) => route.path)

    expect(paths).toEqual(['hall', 'walk', 'me', 'admin', 'system'])
    expect(paths).not.toContain('publish')
    expect(paths).not.toContain('notifications')
    expect(paths).not.toContain('dashboard')
    expect(paths).not.toContain('items')

    const admin = menus.find((route) => route.path === 'admin')
    expect(admin?.meta?.group).toBe('menu.adminGroup')
    expect(admin?.children?.map((child) => child.path)).toEqual(['pets', 'walks'])
  })

  it('普通用户只可见 hall/walk/me，不见管理员分组', () => {
    const userStore = useUserStore()
    userStore.roles = ['user']
    userStore.permissions = ['hall:read', 'walk:read', 'me:read']

    const store = usePermissionStore()
    const menus = store.initRoutes()

    expect(menus.map((route) => route.path)).toEqual(['hall', 'walk', 'me'])
  })

  it('管理员分组父级无子权限时整组隐藏（如无 admin:* 权限）', () => {
    const userStore = useUserStore()
    userStore.roles = ['user']
    userStore.permissions = ['hall:read', 'walk:read', 'me:read', 'user:manage']

    const store = usePermissionStore()
    const menus = store.initRoutes()

    // 有 user:manage 则 system 出现；无任何 admin:* 则 admin 整组隐藏
    expect(menus.map((route) => route.path)).toContain('system')
    expect(menus.map((route) => route.path)).not.toContain('admin')
  })
})
