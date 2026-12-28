import { describe, it, expect } from 'vitest'
import { agePartsFromBirthday } from '@/utils/age'

const NOW = new Date(2026, 0, 10) // 2026-01-10

describe('agePartsFromBirthday', () => {
  it('满若干年又若干月：返回岁与月', () => {
    expect(agePartsFromBirthday('2023-06-15', NOW)).toEqual({ years: 2, months: 6 })
  })

  it('恰好满整年：月为 0', () => {
    expect(agePartsFromBirthday('2024-01-10', NOW)).toEqual({ years: 2, months: 0 })
  })

  it('不足一年：只返回月', () => {
    expect(agePartsFromBirthday('2025-11-15', NOW)).toEqual({ years: 0, months: 1 })
  })

  it('不足一个月：返回 0 岁 0 月', () => {
    expect(agePartsFromBirthday('2026-01-01', NOW)).toEqual({ years: 0, months: 0 })
  })

  it('生日当天：0 岁 0 月', () => {
    expect(agePartsFromBirthday('2026-01-10', NOW)).toEqual({ years: 0, months: 0 })
  })

  it('非法格式返回 null', () => {
    expect(agePartsFromBirthday('15-06-2023', NOW)).toBeNull()
    expect(agePartsFromBirthday('2023/06/15', NOW)).toBeNull()
    expect(agePartsFromBirthday('', NOW)).toBeNull()
  })

  it('不存在的日期返回 null', () => {
    expect(agePartsFromBirthday('2023-02-30', NOW)).toBeNull()
    expect(agePartsFromBirthday('2023-13-01', NOW)).toBeNull()
  })

  it('晚于今天的生日返回 null', () => {
    expect(agePartsFromBirthday('2027-01-01', NOW)).toBeNull()
  })
})
