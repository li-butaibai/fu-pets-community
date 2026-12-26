import { useUserStore } from '@/stores/user'

export function usePermission() {
  const userStore = useUserStore()

  function hasRole(role: string | string[]): boolean {
    const roles = Array.isArray(role) ? role : [role]
    return roles.some((item) => userStore.roles.includes(item))
  }

  function hasPermission(code: string | string[]): boolean {
    const codes = Array.isArray(code) ? code : [code]
    if (codes.length === 0) return true
    return codes.some((item) => userStore.permissions.includes(item))
  }

  return { hasRole, hasPermission }
}
