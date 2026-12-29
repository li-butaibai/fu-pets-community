<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { moderationApi } from '@/api/social/moderation'
import { feedback } from '@/utils/feedback'
import { REPORT_REASON_CODES, REPORT_TARGET_TYPES } from '@/constants/social'
import type { ReportTargetType } from '@/api/types/social'

const props = defineProps<{
  targetType: ReportTargetType
  targetId: number
}>()

const { t } = useI18n()

const visible = ref(false)
const reasonCode = ref('')
const submitting = ref(false)

const reasonOptions = computed(() =>
  REPORT_REASON_CODES.map((code) => ({ value: code, label: t(`report.reasons.${code}`) })),
)

function open(): void {
  reasonCode.value = ''
  visible.value = true
}

function close(): void {
  if (submitting.value) return
  visible.value = false
}

async function submit(): Promise<void> {
  if (!reasonCode.value) return
  // 后端 ReportTargetType 为唯一权威（非法值 60001）；这里只做防御性提示，不拦截后端判定。
  if (!REPORT_TARGET_TYPES.includes(props.targetType)) {
    feedback.error(t('report.invalidTarget'))
    return
  }
  submitting.value = true
  try {
    const reason = t(`report.reasons.${reasonCode.value}`)
    await moderationApi.report({ targetType: props.targetType, targetId: props.targetId, reason })
    feedback.success(t('report.submitSuccess'))
    visible.value = false
  } catch {
    // http 层已提示（60001 / 10003 等）
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <el-button data-test="report" @click="open">{{ t('report.report') }}</el-button>

  <el-dialog
    v-model="visible"
    :title="t('report.title')"
    data-test="report-dialog"
    :close-on-click-modal="false"
    width="360px"
    @closed="reasonCode = ''"
  >
    <div class="report__label">{{ t('report.selectReason') }}</div>
    <el-radio-group v-model="reasonCode" class="report__reasons">
      <el-radio
        v-for="option in reasonOptions"
        :key="option.value"
        :value="option.value"
        :data-test="`report-reason-${option.value}`"
      >
        {{ option.label }}
      </el-radio>
    </el-radio-group>

    <template #footer>
      <el-button data-test="report-cancel" :disabled="submitting" @click="close">
        {{ t('common.cancel') }}
      </el-button>
      <el-button
        type="primary"
        data-test="report-submit"
        :loading="submitting"
        :disabled="!reasonCode"
        @click="submit"
      >
        {{ t('report.submit') }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.report {
  &__label {
    font-size: 13px;
    color: var(--el-text-color-secondary);
    margin-bottom: 8px;
  }

  &__reasons {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
  }
}
</style>
