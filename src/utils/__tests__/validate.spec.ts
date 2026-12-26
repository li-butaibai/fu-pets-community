import { describe, it, expect } from 'vitest'
import { registerSchema } from '@/utils/validate'

const base = {
  username: 'zhangsan',
  password: 'abc12345',
  nickname: '张三',
  provinceCode: '440000',
  cityCode: '440300',
  districtCode: '440305',
}

describe('registerSchema', () => {
  it('accepts a valid registration payload', () => {
    expect(registerSchema.safeParse(base).success).toBe(true)
  })

  it('rejects a password shorter than 8 characters', () => {
    expect(registerSchema.safeParse({ ...base, password: 'abc1234' }).success).toBe(false)
  })

  it('rejects a password without letters', () => {
    expect(registerSchema.safeParse({ ...base, password: '12345678' }).success).toBe(false)
  })

  it('rejects a password without digits', () => {
    expect(registerSchema.safeParse({ ...base, password: 'abcdefgh' }).success).toBe(false)
  })

  it('rejects a blank nickname', () => {
    expect(registerSchema.safeParse({ ...base, nickname: '' }).success).toBe(false)
  })

  it('rejects a missing region selection', () => {
    expect(registerSchema.safeParse({ ...base, districtCode: '' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...base, cityCode: '' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...base, provinceCode: '' }).success).toBe(false)
  })
})
