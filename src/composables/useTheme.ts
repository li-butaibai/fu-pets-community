import { computed, ref } from 'vue'
import { useAppStore } from '@/stores/app'
import type { Theme } from '@/constants'

export const isDark = ref(false)

export function applyTheme(value: Theme): void {
  const dark =
    value === 'dark' ||
    (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
}

export function useTheme() {
  const appStore = useAppStore()
  const theme = computed(() => appStore.theme)

  function setTheme(value: Theme): void {
    appStore.setTheme(value)
    applyTheme(value)
  }

  function toggleTheme(): void {
    setTheme(isDark.value ? 'light' : 'dark')
  }

  return { theme, isDark, setTheme, toggleTheme }
}
