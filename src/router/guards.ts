import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/user'
import { usePermissionStore } from '@/stores/permission'
import { useTabsViewStore } from '@/stores/tabsView'
import i18n from '@/plugins/i18n'

export function setupGuards(router: Router): void {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore()
    const userStore = useUserStore()
    const permissionStore = usePermissionStore()

    if (to.meta.requiresAuth && !authStore.isLoggedIn) {
      return { path: '/login', query: { redirect: to.fullPath } }
    }

    if (to.path === '/login' && authStore.isLoggedIn) {
      return { path: '/' }
    }

    if (authStore.isLoggedIn && !userStore.loaded) {
      try {
        await userStore.fetchProfile()
        permissionStore.initRoutes()
      } catch {
        authStore.logout()
        return { path: '/login', query: { redirect: to.fullPath } }
      }
    }

    if (to.meta.roles || to.meta.permissions) {
      if (!permissionStore.checkMeta(to.meta.roles, to.meta.permissions)) {
        return { path: '/403' }
      }
    }

    return true
  })

  router.afterEach((to) => {
    const appTitle = import.meta.env.VITE_APP_TITLE || 'App'
    const title = to.meta.title ? i18n.global.t(to.meta.title) : ''
    document.title = title ? `${title} - ${appTitle}` : appTitle
    if (to.meta.keepAlive && typeof to.name === 'string') {
      useTabsViewStore().addCachedView(to.name)
    }
  })
}
