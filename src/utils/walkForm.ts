import type { WalkPayload } from '@/api/types/social'

/** 发起邀约表单状态（必填字段可为空，供校验判定）。 */
export interface WalkFormState {
  petId: number | null
  dateTime: string
  city: string
  district: string
  location: string
  note: string
  maxPets: number | null
}

export const WALK_REQUIRED_MESSAGE = '请填写日期时段与地点'
export const WALK_SCALE_MESSAGE = '上限最多 100'
export const WALK_MAX_PETS = 100

const CHECKIN_WINDOW_MS = 60 * 60 * 1000

/**
 * 发起预校验（用户侧提示，规则以服务端为准）：日期时段/城市/区域/位置任一缺失 → 50008 文案；
 * 规模上限 >100 → 50002 文案。文案与后端错误码 message 一致。
 */
export function validateWalkForm(state: WalkFormState): string | null {
  if (
    !state.dateTime.trim() ||
    !state.city.trim() ||
    !state.district.trim() ||
    !state.location.trim()
  ) {
    return WALK_REQUIRED_MESSAGE
  }
  if (state.maxPets != null && state.maxPets > WALK_MAX_PETS) {
    return WALK_SCALE_MESSAGE
  }
  return null
}

/**
 * el-date-picker 的 disabledDate：禁用今日之前的日期（只允许今日及以后）。
 * 精确到天；当天内过去的时刻由后端兜底（50009 dateTime > 当前时间）。
 */
export function disablePastDate(date: Date, now: Date = new Date()): boolean {
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  return date.getTime() < startOfToday.getTime()
}

/** 把表单转成后端 WalkPayload：dateTime 直接透传（已为 LocalDateTime 字符串），文本 trim，可选字段剔除。 */
export function toWalkPayload(state: WalkFormState): WalkPayload {
  const payload: WalkPayload = {
    petId: state.petId as number,
    dateTime: state.dateTime.trim(),
    city: state.city.trim(),
    district: state.district.trim(),
    location: state.location.trim(),
  }
  const note = state.note.trim()
  if (note) payload.note = note
  if (state.maxPets != null) payload.maxPets = state.maxPets
  return payload
}

/** 签到窗口 = dateTime ± 1h（闭区间，与后端 WalkInvitation.isWithinWindow 一致）。 */
export function checkinWindow(dateTime: string): { start: Date; end: Date } {
  const base = new Date(dateTime).getTime()
  return {
    start: new Date(base - CHECKIN_WINDOW_MS),
    end: new Date(base + CHECKIN_WINDOW_MS),
  }
}

export function isWithinCheckinWindow(dateTime: string, now: Date = new Date()): boolean {
  const base = new Date(dateTime).getTime()
  const t = now.getTime()
  return t >= base - CHECKIN_WINDOW_MS && t <= base + CHECKIN_WINDOW_MS
}
