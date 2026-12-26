<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AppIcon from '@/components/common/AppIcon.vue'
import { useAppStore } from '@/stores/app'
import { useTheme } from '@/composables/useTheme'
import { feedback } from '@/utils/feedback'

const { t, locale } = useI18n()
const appStore = useAppStore()
const { isDark, toggleTheme } = useTheme()

function toggleLocale(): void {
  const next = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
  locale.value = next
  appStore.setLocale(next)
}

function showToast(): void {
  feedback.success(t('dashboard.showToast'))
}

async function showConfirm(): Promise<void> {
  const ok = await feedback.confirm('确认框演示', t('common.confirm'))
  if (ok) feedback.success(t('common.success'))
}
</script>

<template>
  <div class="dashboard">
    <el-card class="dashboard__welcome">
      <div class="dashboard__welcome-inner">
        <AppIcon name="mdi:paw" :size="32" />
        <span>{{ t('dashboard.welcome') }}</span>
      </div>
    </el-card>

    <el-row :gutter="16" class="dashboard__stats">
      <el-col :xs="24" :sm="8">
        <el-card>
          <div class="stat">
            <AppIcon name="mdi:package-variant" :size="28" color="var(--el-color-primary)" />
            <div class="stat__value">128</div>
            <div class="stat__label">{{ t('dashboard.totalItems') }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card>
          <div class="stat">
            <AppIcon name="mdi:check-circle" :size="28" color="var(--el-color-success)" />
            <div class="stat__value">96</div>
            <div class="stat__label">{{ t('dashboard.activeItems') }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card>
          <div class="stat">
            <AppIcon name="mdi:account-group" :size="28" color="var(--el-color-warning)" />
            <div class="stat__value">1,024</div>
            <div class="stat__label">{{ t('dashboard.totalMembers') }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="dashboard__actions">
      <template #header>{{ t('dashboard.permissionDemo') }}</template>
      <el-space wrap>
        <el-button @click="toggleTheme">
          <AppIcon :name="isDark ? 'mdi:weather-sunny' : 'mdi:weather-night'" />
          {{ t('dashboard.themeToggle') }}
        </el-button>
        <el-button @click="toggleLocale">
          <AppIcon name="mdi:translate" />
          {{ t('dashboard.languageToggle') }}
        </el-button>
        <el-button type="success" @click="showToast">{{ t('dashboard.showToast') }}</el-button>
        <el-button type="warning" @click="showConfirm">{{ t('dashboard.showConfirm') }}</el-button>
        <el-button v-permission="['item:delete']" type="danger">
          <AppIcon name="mdi:shield-check" />
          {{ t('dashboard.adminOnly') }}
        </el-button>
      </el-space>
      <p class="dashboard__hint">
        用户拥有 item:read / create / update / delete 权限码；上方红按钮由
        v-permission="['item:delete']" 控制显隐。
      </p>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__welcome-inner {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 18px;
    font-weight: 600;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
    padding: 8px 0;

    &__value {
      font-size: 28px;
      font-weight: 700;
    }

    &__label {
      color: var(--el-text-color-secondary);
      font-size: 13px;
    }
  }

  &__hint {
    margin: 16px 0 0;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}
</style>
