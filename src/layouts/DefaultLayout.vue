<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
import { useNotificationStore } from '@/stores/notification'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

const appStore = useAppStore()
const authStore = useAuthStore()
const userStore = useUserStore()
const permissionStore = usePermissionStore()
const tabsViewStore = useTabsViewStore()
const notificationStore = useNotificationStore()
const { isDark, toggleTheme } = useTheme()

const { sidebarCollapsed } = storeToRefs(appStore)
const { unreadCount } = storeToRefs(notificationStore)
const menus = computed(() => permissionStore.menus)
const cachedViews = computed(() => tabsViewStore.cachedViews)

onMounted(() => {
  void notificationStore.load()
})

/** 顶栏搜索词（本期仅 UI 占位，全局搜索无后端能力，先不接查询）。 */
const searchKeyword = ref('')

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

interface MenuGroup {
  label?: string
  items: RouteRecordRaw[]
}

/** 无分组的主入口（宠物大厅 / 约遛 / 我的）。 */
const mainMenus = computed(() => menus.value.filter((item) => !item.meta?.group))

/** 带分组标签的菜单（当前只有「管理员专属」）。 */
const adminGroups = computed<MenuGroup[]>(() => {
  const groups: MenuGroup[] = []
  for (const item of menus.value) {
    const label = item.meta?.group
    if (!label) continue
    let group = groups.find((g) => g.label === label)
    if (!group) {
      group = { label, items: [] }
      groups.push(group)
    }
    group.items.push(item)
  }
  return groups
})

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
      <div class="layout__nav">
        <el-menu
          :default-active="menuActive"
          :collapse="sidebarCollapsed"
          :collapse-transition="false"
          class="layout__menu"
          router
        >
          <template v-for="item in mainMenus" :key="item.path">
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
                :index="resolvePath('/', item.path + '/' + child.path)"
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

        <template v-for="group in adminGroups" :key="group.label">
          <div v-if="group.label && !sidebarCollapsed" class="layout__menu-group">
            {{ t(group.label) }}
          </div>
          <el-menu
            :default-active="menuActive"
            :collapse="sidebarCollapsed"
            :collapse-transition="false"
            class="layout__menu"
            router
          >
            <template v-for="item in group.items" :key="item.path">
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
                  :index="resolvePath('/', item.path + '/' + child.path)"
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
        </template>
      </div>
    </el-aside>

    <el-container class="layout__body">
      <el-header class="layout__header">
        <div class="layout__header-left">
          <el-button text @click="appStore.toggleSidebar()">
            <AppIcon name="mdi:menu" :size="20" />
          </el-button>
          <el-input
            v-model="searchKeyword"
            class="layout__search"
            :placeholder="t('social.searchPlaceholder')"
            clearable
          >
            <template #prefix>
              <AppIcon name="mdi:magnify" :size="16" />
            </template>
          </el-input>
        </div>
        <div class="layout__header-right">
          <el-badge :value="unreadCount" :max="99" :hidden="unreadCount === 0" class="layout__bell">
            <el-button text data-test="notify-bell" @click="router.push('/notifications')">
              <AppIcon name="mdi:bell-outline" :size="20" />
            </el-button>
          </el-badge>
          <el-button type="primary" @click="router.push('/publish')">
            <AppIcon name="mdi:plus" :size="16" />
            {{ t('social.publish') }}
          </el-button>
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

  &__nav {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  &__menu {
    flex: none;
    border-right: none;
  }

  &__menu-group {
    padding: 16px 20px 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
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
    flex: 1;
  }

  &__header-right {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__search {
    max-width: 320px;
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
