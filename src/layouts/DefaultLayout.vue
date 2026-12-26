<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import AppIcon from '@/components/common/AppIcon.vue'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/user'
import { usePermissionStore } from '@/stores/permission'
import { useTabsViewStore } from '@/stores/tabsView'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

const appStore = useAppStore()
const authStore = useAuthStore()
const userStore = useUserStore()
const permissionStore = usePermissionStore()
const tabsViewStore = useTabsViewStore()
const { isDark, toggleTheme } = useTheme()

const { sidebarCollapsed } = storeToRefs(appStore)
const menus = computed(() => permissionStore.menus)
const cachedViews = computed(() => tabsViewStore.cachedViews)

function resolvePath(base: string, path: string): string {
  if (path.startsWith('/')) return path
  return `${base}/${path}`.replace(/\/{2,}/g, '/')
}

interface TabGroup {
  route: RouteRecordRaw
  path: string
}

function collectTabGroups(routes: RouteRecordRaw[], base = ''): TabGroup[] {
  const groups: TabGroup[] = []
  for (const route of routes) {
    const full = resolvePath(base, route.path)
    if (route.meta?.tabGroup) groups.push({ route, path: full })
    if (route.children && route.children.length)
      groups.push(...collectTabGroups(route.children, full))
  }
  return groups
}

const activeTabGroup = computed(() =>
  collectTabGroups(menus.value).find((group) => route.path.startsWith(group.path)),
)

const menuActive = computed(() => activeTabGroup.value?.path ?? route.path)

function toggleLocale(): void {
  const next = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
  locale.value = next
  appStore.setLocale(next)
}

function handleLogout(): void {
  authStore.logout()
  void router.push('/login')
}
</script>

<template>
  <el-container class="layout">
    <el-aside :width="sidebarCollapsed ? '64px' : '220px'" class="layout__aside">
      <div class="layout__logo">
        <AppIcon name="mdi:paw" :size="24" />
        <span v-if="!sidebarCollapsed" class="layout__logo-text">Pets AI</span>
      </div>
      <el-menu
        :default-active="menuActive"
        :collapse="sidebarCollapsed"
        :collapse-transition="false"
        class="layout__menu"
        router
      >
        <template v-for="item in menus" :key="item.path">
          <el-sub-menu
            v-if="item.children && item.children.length"
            :index="resolvePath('/', item.path)"
          >
            <template #title>
              <AppIcon v-if="item.meta?.icon" :name="item.meta.icon" />
              <span>{{ t(item.meta?.title ?? '') }}</span>
            </template>
            <el-menu-item
              v-for="child in item.children"
              :key="child.path"
              :index="resolvePath(item.path, child.path)"
            >
              <AppIcon v-if="child.meta?.icon" :name="child.meta.icon" />
              <span>{{ t(child.meta?.title ?? '') }}</span>
            </el-menu-item>
          </el-sub-menu>
          <el-menu-item v-else :index="resolvePath('/', item.path)">
            <AppIcon v-if="item.meta?.icon" :name="item.meta.icon" />
            <span>{{ t(item.meta?.title ?? '') }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>

    <el-container class="layout__body">
      <el-header class="layout__header">
        <div class="layout__header-left">
          <el-button text @click="appStore.toggleSidebar()">
            <AppIcon name="mdi:menu" :size="20" />
          </el-button>
          <span class="layout__title">{{ t(route.meta.title ?? '') }}</span>
        </div>
        <div class="layout__header-right">
          <el-button text @click="toggleLocale">
            <AppIcon name="mdi:translate" :size="18" />
            <span>{{ locale === 'zh-CN' ? '中文' : 'EN' }}</span>
          </el-button>
          <el-button text @click="toggleTheme">
            <AppIcon :name="isDark ? 'mdi:weather-sunny' : 'mdi:weather-night'" :size="18" />
          </el-button>
          <el-dropdown>
            <span class="layout__user">
              <el-avatar :size="28">{{ userStore.profile?.nickname?.charAt(0) ?? 'U' }}</el-avatar>
              <span class="layout__username">{{
                userStore.profile?.nickname ?? userStore.profile?.username
              }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">{{ t('auth.logout') }}</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="layout__main">
        <div v-if="activeTabGroup" class="layout__tabs">
          <router-link
            v-for="child in activeTabGroup.route.children ?? []"
            :key="child.path"
            :to="resolvePath(activeTabGroup.path, child.path)"
            class="layout__tab"
            :class="{
              'layout__tab--active': route.path === resolvePath(activeTabGroup.path, child.path),
            }"
          >
            {{ t(child.meta?.title ?? '') }}
          </router-link>
        </div>
        <router-view v-slot="{ Component, route: r }">
          <keep-alive :include="cachedViews">
            <component :is="Component" :key="r.fullPath" />
          </keep-alive>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped lang="scss">
.layout {
  height: 100vh;

  &__aside {
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--el-border-color-light);
    background-color: var(--el-bg-color);
    transition: width 0.2s;
    overflow: hidden;
  }

  &__logo {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 60px;
    padding: 0 20px;
    font-weight: 700;
    color: var(--el-color-primary);
    white-space: nowrap;
  }

  &__menu {
    flex: 1;
    border-right: none;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 60px;
    border-bottom: 1px solid var(--el-border-color-light);
    background-color: var(--el-bg-color);
  }

  &__header-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__header-right {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__title {
    font-size: 16px;
    font-weight: 600;
  }

  &__user {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 8px;
    cursor: pointer;
    outline: none;
  }

  &__username {
    font-size: 14px;
  }

  &__main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    background-color: var(--el-bg-color-page);
  }

  &__tabs {
    display: flex;
    gap: 4px;
    border-bottom: 1px solid var(--el-border-color-light);
  }

  &__tab {
    padding: 8px 16px;
    font-size: 14px;
    color: var(--el-text-color-regular);
    text-decoration: none;
    border-bottom: 2px solid transparent;

    &--active {
      color: var(--el-color-primary);
      font-weight: 600;
      border-bottom-color: var(--el-color-primary);
    }
  }
}
</style>
