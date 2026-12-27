import { describe, it, expect } from 'vitest'
import { registerSchema, roleCreateSchema, roleUpdateSchema } from '@/utils/validate'

const base = {
  username: 'zhangsan',
  password: 'abc12345',
  nickname: '张三',
  avatar: 'http://a/avatar.png',
  phone: '13800000000',
  email: 'zhangsan@example.com',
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

  it('rejects a missing avatar', () => {
    expect(registerSchema.safeParse({ ...base, avatar: '' }).success).toBe(false)
  })

  it('rejects an invalid phone number', () => {
    expect(registerSchema.safeParse({ ...base, phone: '123' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...base, phone: '1380000000' }).success).toBe(false)
  })

  it('accepts an empty optional email but rejects a malformed one', () => {
    expect(registerSchema.safeParse({ ...base, email: '' }).success).toBe(true)
    expect(registerSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false)
  })
})

describe('roleCreateSchema', () => {
  const base = { code: 'operator', name: '运营', permissionIds: [4] }

  it('accepts a valid role payload', () => {
    expect(roleCreateSchema.safeParse(base).success).toBe(true)
  })

  it('rejects an uppercase code', () => {
    expect(roleCreateSchema.safeParse({ ...base, code: 'Operator' }).success).toBe(false)
  })

  it('rejects a code containing invalid characters', () => {
    expect(roleCreateSchema.safeParse({ ...base, code: 'operator-role' }).success).toBe(false)
  })

  it('rejects a blank name', () => {
    expect(roleCreateSchema.safeParse({ ...base, name: '' }).success).toBe(false)
  })

  it('allows an empty permission set', () => {
    expect(roleCreateSchema.safeParse({ ...base, permissionIds: [] }).success).toBe(true)
  })
})

describe('roleUpdateSchema', () => {
  it('accepts a name with permissions', () => {
    expect(roleUpdateSchema.safeParse({ name: '运营', permissionIds: [4, 5] }).success).toBe(true)
  })

  it('rejects a blank name', () => {
    expect(roleUpdateSchema.safeParse({ name: '', permissionIds: [] }).success).toBe(false)
  })
})
