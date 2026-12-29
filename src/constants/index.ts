export const STORAGE_KEYS = {
  token: 'token',
  refreshToken: 'refresh-token',
  locale: 'locale',
  theme: 'theme',
  currentPet: 'current-pet',
} as const

export const DEFAULT_LOCALE = 'zh-CN' as const
export type Locale = 'zh-CN' | 'en-US'

export type Theme = 'light' | 'dark' | 'system'

/** Category options for the sample Items CRUD view. */
export const ITEM_CATEGORIES = ['food', 'toy', 'medicine', 'accessory'] as const

/** System-provided default dog avatar, selectable when no image is uploaded. */
export const DEFAULT_AVATAR_URL = '/default-avatar.svg'
