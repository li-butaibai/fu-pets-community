<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import { useAppStore } from '@/stores/app'
import { applyTheme } from '@/composables/useTheme'

const { locale } = useI18n()
const appStore = useAppStore()

const uiLocale = computed(() => (locale.value === 'zh-CN' ? zhCn : en))

watch(
  () => appStore.theme,
  (value) => applyTheme(value),
  { immediate: true },
)
</script>

<template>
  <el-config-provider :locale="uiLocale">
    <router-view />
  </el-config-provider>
</template>
