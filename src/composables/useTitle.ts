import { watch } from 'vue'
import { useRoute } from 'vue-router'
import i18n from '@/plugins/i18n'

export function useTitle(): void {
  const route = useRoute()
  watch(
    () => route.meta.title,
    (title) => {
      const appTitle = import.meta.env.VITE_APP_TITLE || 'App'
      const display = title ? i18n.global.t(title) : ''
      document.title = display ? `${display} - ${appTitle}` : appTitle
    },
    { immediate: true },
  )
}
