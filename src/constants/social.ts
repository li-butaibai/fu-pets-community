import type { Species, WalkStatus } from '@/api/types/social'

/** 种类展示文案（骨架，后续接 i18n 时迁移到语言包）。 */
export const SPECIES_LABEL: Record<Species, string> = {
  DOG: '狗',
  CAT: '猫',
  OTHER: '其他',
}

export const SPECIES_EMOJI: Record<Species, string> = {
  DOG: '🐶',
  CAT: '🐱',
  OTHER: '🐾',
}

export const WALK_STATUS_LABEL: Record<WalkStatus, string> = {
  RECRUITING: '招募中',
  PENDING_CONFIRM: '待确认',
  SUCCESS: '组局成功',
  FULFILLED: '已履约',
  NO_SHOW: '已爽约',
  CANCELLED: '已取消',
  EXPIRED: '已过期',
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
