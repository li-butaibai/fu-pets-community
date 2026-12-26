export const STORAGE_KEYS = {
  token: 'token',
  refreshToken: 'refresh-token',
  locale: 'locale',
  theme: 'theme',
} as const

export const DEFAULT_LOCALE = 'zh-CN' as const
export type Locale = 'zh-CN' | 'en-US'

export type Theme = 'light' | 'dark' | 'system'

/** Category options for the sample Items CRUD view. */
export const ITEM_CATEGORIES = ['food', 'toy', 'medicine', 'accessory'] as const
