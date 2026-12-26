import { ref } from 'vue'
import { defineStore } from 'pinia'
import { localCache } from '@/utils/storage'
import { STORAGE_KEYS, DEFAULT_LOCALE } from '@/constants'
import type { Locale, Theme } from '@/constants'

export const useAppStore = defineStore('app', () => {
  const locale = ref<Locale>(
    (localCache.get(STORAGE_KEYS.locale) as Locale | null) ?? DEFAULT_LOCALE,
  )
  const theme = ref<Theme>((localCache.get(STORAGE_KEYS.theme) as Theme | null) ?? 'light')
  const sidebarCollapsed = ref(false)

  function setLocale(value: Locale): void {
    locale.value = value
    localCache.set(STORAGE_KEYS.locale, value)
  }

  function setTheme(value: Theme): void {
    theme.value = value
    localCache.set(STORAGE_KEYS.theme, value)
  }

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  return { locale, theme, sidebarCollapsed, setLocale, setTheme, toggleSidebar }
})
