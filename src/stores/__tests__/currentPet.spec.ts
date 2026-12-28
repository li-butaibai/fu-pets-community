import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { localCache } from '@/utils/storage'
import { STORAGE_KEYS } from '@/constants'
import { useCurrentPetStore } from '@/stores/currentPet'
import type { PetSummary } from '@/api/types/social'

const PET: PetSummary = {
  id: 1,
  nickname: '旺财',
  species: 'DOG',
  breed: '柯基',
  avatarUrl: '/uploads/202612/abc.png',
}

beforeEach(() => {
  setActivePinia(createPinia())
  localCache.clear()
})

describe('currentPet store', () => {
  it('setCurrentPet 写入状态并持久化', () => {
    const store = useCurrentPetStore()
    store.setCurrentPet(PET)

    expect(store.currentPet).toEqual(PET)
    expect(localCache.get<PetSummary>(STORAGE_KEYS.currentPet)).toEqual(PET)
  })

  it('初始化时从持久化恢复当前宠物', () => {
    localCache.set(STORAGE_KEYS.currentPet, PET)

    const store = useCurrentPetStore()
    expect(store.currentPet).toEqual(PET)
  })

  it('clearCurrentPet 清空状态与持久化', () => {
    const store = useCurrentPetStore()
    store.setCurrentPet(PET)
    store.clearCurrentPet()

    expect(store.currentPet).toBeNull()
    expect(localCache.get(STORAGE_KEYS.currentPet)).toBeNull()
  })

  it('setCurrentPet(null) 等价于清空', () => {
    const store = useCurrentPetStore()
    store.setCurrentPet(PET)
    store.setCurrentPet(null)

    expect(store.currentPet).toBeNull()
    expect(localCache.get(STORAGE_KEYS.currentPet)).toBeNull()
  })
})
