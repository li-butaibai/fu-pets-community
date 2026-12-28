import { describe, it, expect } from 'vitest'
import { petLevelBlockPayload, accountLevelBlockPayload } from '@/utils/block'

describe('block payload 构造', () => {
  it('宠物级拉黑携带 targetPetId', () => {
    expect(petLevelBlockPayload(3)).toEqual({ level: 'PET', targetPetId: 3 })
  })

  it('账号级拉黑携带 targetAccountId', () => {
    expect(accountLevelBlockPayload(9)).toEqual({ level: 'ACCOUNT', targetAccountId: 9 })
  })

  it('账号级拉黑缺 targetAccountId 时返回 null（不可构造）', () => {
    expect(accountLevelBlockPayload(undefined)).toBeNull()
  })
})
