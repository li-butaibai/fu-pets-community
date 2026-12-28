import { ref } from 'vue'
import { defineStore } from 'pinia'
import { localCache } from '@/utils/storage'
import { STORAGE_KEYS } from '@/constants'
import type { PetSummary } from '@/api/types/social'

/** 当前宠物上下文：持久化到 localStorage，供发动态 / 关注 / 约遛等后续视图使用。 */
export const useCurrentPetStore = defineStore('currentPet', () => {
  const currentPet = ref<PetSummary | null>(localCache.get<PetSummary>(STORAGE_KEYS.currentPet))

  function setCurrentPet(pet: PetSummary | null): void {
    currentPet.value = pet
    if (pet) localCache.set(STORAGE_KEYS.currentPet, pet)
    else localCache.remove(STORAGE_KEYS.currentPet)
  }

  function clearCurrentPet(): void {
    setCurrentPet(null)
  }

  return { currentPet, setCurrentPet, clearCurrentPet }
})
