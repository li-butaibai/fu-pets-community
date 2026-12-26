<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const router = useRouter()
const { t } = useI18n()
</script>

<template>
  <div class="error-page">
    <div class="error-page__code">403</div>
    <div class="error-page__text">{{ t('error.forbidden') }}</div>
    <el-button type="primary" @click="router.push('/dashboard')">
      {{ t('error.backDashboard') }}
    </el-button>
  </div>
</template>

<style scoped lang="scss">
.error-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  min-height: 100vh;

  &__code {
    font-size: 72px;
    font-weight: 800;
    color: var(--el-color-primary);
  }

  &__text {
    font-size: 16px;
    color: var(--el-text-color-secondary);
  }
}
</style>
