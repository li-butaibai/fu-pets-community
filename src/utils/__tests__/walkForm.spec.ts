import { describe, it, expect } from 'vitest'
import {
  validateWalkForm,
  toWalkPayload,
  checkinWindow,
  isWithinCheckinWindow,
  disablePastDate,
  WALK_REQUIRED_MESSAGE,
  WALK_SCALE_MESSAGE,
  type WalkFormState,
} from '@/utils/walkForm'

const BASE: WalkFormState = {
  petId: 1,
  dateTime: '2026-12-28T15:00:00',
  city: '深圳市',
  district: '南山区',
  location: '深圳湾公园',
  note: '周末一起跑',
  maxPets: null,
}

describe('validateWalkForm', () => {
  it('缺日期时段/城市/区域/位置任一 → 请填写日期时段与地点', () => {
    expect(validateWalkForm({ ...BASE, dateTime: '' })).toBe(WALK_REQUIRED_MESSAGE)
    expect(validateWalkForm({ ...BASE, dateTime: '  ' })).toBe(WALK_REQUIRED_MESSAGE)
    expect(validateWalkForm({ ...BASE, city: '' })).toBe(WALK_REQUIRED_MESSAGE)
    expect(validateWalkForm({ ...BASE, district: '' })).toBe(WALK_REQUIRED_MESSAGE)
    expect(validateWalkForm({ ...BASE, location: '  ' })).toBe(WALK_REQUIRED_MESSAGE)
  })

  it('规模上限 >100 → 上限最多 100', () => {
    expect(validateWalkForm({ ...BASE, maxPets: 101 })).toBe(WALK_SCALE_MESSAGE)
  })

  it('合法表单通过', () => {
    expect(validateWalkForm({ ...BASE, maxPets: 100 })).toBeNull()
    expect(validateWalkForm({ ...BASE, maxPets: null })).toBeNull()
  })
})

describe('toWalkPayload', () => {
  it('组装 petId/dateTime，文本 trim，maxPets 缺省剔除', () => {
    const payload = toWalkPayload({ ...BASE, note: '  周末一起跑  ' })
    expect(payload).toEqual({
      petId: 1,
      dateTime: '2026-12-28T15:00:00',
      city: '深圳市',
      district: '南山区',
      location: '深圳湾公园',
      note: '周末一起跑',
    })
    expect(payload.maxPets).toBeUndefined()
    expect(toWalkPayload({ ...BASE, maxPets: 5 }).maxPets).toBe(5)
  })
})

describe('disablePastDate', () => {
  const NOW = new Date('2026-12-29T12:00:00')

  it('禁用今日之前的日期，允许今日及以后', () => {
    expect(disablePastDate(new Date('2026-12-28T23:59:59'), NOW)).toBe(true)
    expect(disablePastDate(new Date('2026-12-29T00:00:00'), NOW)).toBe(false)
    expect(disablePastDate(new Date('2026-12-30T00:00:00'), NOW)).toBe(false)
  })
})

describe('checkinWindow / isWithinCheckinWindow', () => {
  it('签到窗口为 dateTime ± 1h 闭区间', () => {
    const { start, end } = checkinWindow('2026-12-28T15:00:00')
    expect(start.getTime()).toBe(new Date('2026-12-28T14:00:00').getTime())
    expect(end.getTime()).toBe(new Date('2026-12-28T16:00:00').getTime())
  })

  it('窗口内（含边界）true，窗口外 false', () => {
    const dateTime = '2026-12-28T15:00:00'
    expect(isWithinCheckinWindow(dateTime, new Date('2026-12-28T14:00:00'))).toBe(true)
    expect(isWithinCheckinWindow(dateTime, new Date('2026-12-28T16:00:00'))).toBe(true)
    expect(isWithinCheckinWindow(dateTime, new Date('2026-12-28T13:59:00'))).toBe(false)
    expect(isWithinCheckinWindow(dateTime, new Date('2026-12-28T16:01:00'))).toBe(false)
  })
})
