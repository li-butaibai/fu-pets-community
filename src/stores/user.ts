import { ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import type { UserProfile } from '@/api/types/auth'

export const useUserStore = defineStore('user', () => {
  const profile = ref<UserProfile | null>(null)
  const roles = ref<string[]>([])
  const permissions = ref<string[]>([])
  const loaded = ref(false)

  async function fetchProfile(): Promise<void> {
    const data = await authApi.getProfile()
    profile.value = data
    roles.value = data.roles ?? []
    permissions.value = data.permissions ?? []
    loaded.value = true
  }

  function reset(): void {
    profile.value = null
    roles.value = []
    permissions.value = []
    loaded.value = false
  }

  return { profile, roles, permissions, loaded, fetchProfile, reset }
})
