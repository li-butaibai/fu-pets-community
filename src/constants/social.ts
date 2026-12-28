import type {
  AgeUnit,
  Gender,
  NotificationType,
  PetStatus,
  ReportTargetType,
  Species,
  WalkSignupStatus,
  WalkStatus,
} from '@/api/types/social'

/** 种类顺序（10 类，与后端 Species 枚举一致，供下拉与 mock 复用）。 */
export const SPECIES_ORDER: readonly Species[] = [
  'DOG',
  'CAT',
  'BIRD',
  'FISH',
  'RABBIT',
  'RODENT',
  'TURTLE',
  'REPTILE',
  'AMPHIBIAN',
  'EXOTIC',
] as const

/** 种类展示文案（骨架，后续接 i18n 时迁移到语言包）。 */
export const SPECIES_LABEL: Record<Species, string> = {
  DOG: '犬',
  CAT: '猫',
  BIRD: '鸟',
  FISH: '鱼',
  RABBIT: '兔',
  RODENT: '鼠类',
  TURTLE: '龟',
  REPTILE: '爬宠',
  AMPHIBIAN: '两栖',
  EXOTIC: '异宠',
}

export const SPECIES_EMOJI: Record<Species, string> = {
  DOG: '🐶',
  CAT: '🐱',
  BIRD: '🦜',
  FISH: '🐠',
  RABBIT: '🐰',
  RODENT: '🐹',
  TURTLE: '🐢',
  REPTILE: '🦎',
  AMPHIBIAN: '🐸',
  EXOTIC: '🦔',
}

export const GENDER_LABEL: Record<Gender, string> = {
  MALE: '公',
  FEMALE: '母',
  UNKNOWN: '未知',
}

export const AGE_UNIT_LABEL: Record<AgeUnit, string> = {
  YEAR: '岁',
  MONTH: '月',
}

/** 系统内置默认宠物头像（png 为后端校验的合法图片格式）。 */
export const DEFAULT_PET_AVATAR_URL = '/default-pet.png'

export const WALK_STATUS_LABEL: Record<WalkStatus, string> = {
  RECRUITING: '招募中',
  PENDING_CONFIRM: '待确认',
  SUCCESS: '组局成功',
  FULFILLED: '已履约',
  NO_SHOW: '已爽约',
  CANCELLED: '已取消',
  EXPIRED: '已过期',
}

/** 宠物状态展示文案（后台管理列表）。 */
export const PET_STATUS_LABEL: Record<PetStatus, string> = {
  NORMAL: '正常',
  OFFLINE: '已下架',
  DELETED: '已删除',
}

/** 宠物状态 → el-tag 类型。 */
export const PET_STATUS_TAG: Record<PetStatus, 'success' | 'danger' | 'info'> = {
  NORMAL: 'success',
  OFFLINE: 'danger',
  DELETED: 'info',
}

/** 约遛状态 → el-tag 类型。 */
export const WALK_STATUS_TAG: Record<
  WalkStatus,
  'primary' | 'success' | 'warning' | 'danger' | 'info'
> = {
  RECRUITING: 'primary',
  PENDING_CONFIRM: 'warning',
  SUCCESS: 'success',
  FULFILLED: 'success',
  NO_SHOW: 'warning',
  CANCELLED: 'danger',
  EXPIRED: 'info',
}

/** 约遛报名状态文案。 */
export const WALK_SIGNUP_STATUS_LABEL: Record<WalkSignupStatus, string> = {
  SIGNED: '已报名',
  CONFIRMED: '已确认',
  WITHDRAWN: '已撤回',
}

/** 通知类型文案（后端不返回触发者昵称，前端按类型展示）。 */
export const NOTIFICATION_TYPE_LABEL: Record<NotificationType, string> = {
  FOLLOWED: '有宠物关注了你',
  LIKED: '你的动态被点赞',
  COMMENTED: '你的动态收到新评论',
  FOLLOW_REQUEST: '收到关注请求',
  WALK_SIGNUP: '你的约遛收到新报名',
  WALK_CONFIRM: '你的报名已确认',
  WALK_CANCEL: '约遛已取消',
  WALK_WITHDRAW: '有宠物撤回了报名',
}

export const NOTIFICATION_TYPE_EMOJI: Record<NotificationType, string> = {
  FOLLOWED: '🐾',
  LIKED: '❤️',
  COMMENTED: '💬',
  FOLLOW_REQUEST: '🐾',
  WALK_SIGNUP: '🐕',
  WALK_CONFIRM: '✅',
  WALK_CANCEL: '❌',
  WALK_WITHDRAW: '↩️',
}

/** 举报对象类型白名单（后端 ReportTargetType 为唯一权威，前端只做防御性提示）。 */
export const REPORT_TARGET_TYPES: readonly ReportTargetType[] = ['PET', 'POST', 'WALK']

/** 举报原因预置选项 code（文案走 i18n `report.reasons.*`，提交时透传对应中文文案）。 */
export const REPORT_REASON_CODES = [
  'illegal',
  'porn',
  'spam',
  'abuse',
  'falseInfo',
  'other',
] as const

export type ReportReasonCode = (typeof REPORT_REASON_CODES)[number]
