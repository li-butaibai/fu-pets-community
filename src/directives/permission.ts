import type { Directive } from 'vue'
import { useUserStore } from '@/stores/user'

export const permission: Directive<HTMLElement, string | string[]> = {
  mounted(el, binding) {
    const userStore = useUserStore()
    const codes = Array.isArray(binding.value) ? binding.value : [binding.value]
    const allowed = codes.some((code) => userStore.permissions.includes(code))
    if (!allowed) {
      el.parentNode?.removeChild(el)
    }
  },
}
