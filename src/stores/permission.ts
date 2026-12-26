import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { RouteRecordRaw } from 'vue-router'
import { rootRoute } from '@/router/routes'
import { useUserStore } from './user'

export const usePermissionStore = defineStore('permission', () => {
  const userStore = useUserStore()
  const accessibleRoutes = ref<RouteRecordRaw[]>([])

  const menus = computed(() => accessibleRoutes.value)

  function hasRole(roles?: string[]): boolean {
    if (!roles || roles.length === 0) return true
    return roles.some((role) => userStore.roles.includes(role))
  }

  function hasPermission(permissions?: string[]): boolean {
    if (!permissions || permissions.length === 0) return true
    return permissions.some((code) => userStore.permissions.includes(code))
  }

  function checkMeta(roles?: string[], permissions?: string[]): boolean {
    return hasRole(roles) && hasPermission(permissions)
  }

  function filterByPermission(routes: RouteRecordRaw[]): RouteRecordRaw[] {
    return routes.filter((route) => checkMeta(route.meta?.roles, route.meta?.permissions))
  }

  function initRoutes(): RouteRecordRaw[] {
    accessibleRoutes.value = filterByPermission(rootRoute.children ?? [])
    return accessibleRoutes.value
  }

  function reset(): void {
    accessibleRoutes.value = []
  }

  return { accessibleRoutes, menus, hasRole, hasPermission, checkMeta, initRoutes, reset }
})
