import { createI18n } from 'vue-i18n'
import zhCN from '@/locales/zh-CN'
import enUS from '@/locales/en-US'
import { localCache } from '@/utils/storage'
import { STORAGE_KEYS, DEFAULT_LOCALE } from '@/constants'

const locale = (localCache.get(STORAGE_KEYS.locale) as string | null) ?? DEFAULT_LOCALE

const i18n = createI18n({
  legacy: false,
  locale,
  fallbackLocale: DEFAULT_LOCALE,
  messages: {
    'zh-CN': zhCN,
    'en-US': enUS,
  },
})

export default i18n
