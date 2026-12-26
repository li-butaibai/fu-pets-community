import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/utils/http/token'
import type { LoginPayload } from '@/api/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(getAccessToken())
  const refreshToken = ref<string>(getRefreshToken())

  const isLoggedIn = computed(() => Boolean(token.value))

  async function login(payload: LoginPayload): Promise<void> {
    const data = await authApi.login(payload)
    setTokens(data.accessToken, data.refreshToken)
    token.value = data.accessToken
    refreshToken.value = data.refreshToken
  }

  function logout(): void {
    const current = refreshToken.value
    clearTokens()
    token.value = ''
    refreshToken.value = ''
    // Best-effort revoke on the backend; never blocks or surfaces errors to the caller.
    if (current) {
      void authApi.logout(current).catch(() => {})
    }
  }

  return { token, refreshToken, isLoggedIn, login, logout }
})
