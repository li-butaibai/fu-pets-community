<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import type { PetSummary, WalkVO } from '@/api/types/social'
import { useCurrentPetStore } from '@/stores/currentPet'
import { WALK_STATUS_LABEL, WALK_STATUS_TAG } from '@/constants/social'
import { formatDate } from '@/utils/format'

const props = defineProps<{ walk: WalkVO; initiatorPet: PetSummary }>()

const emit = defineEmits<{
  (e: 'signup'): void
  (e: 'checkin'): void
  (e: 'detail'): void
}>()

const { currentPet } = storeToRefs(useCurrentPetStore())

const isInitiator = computed(() => currentPet.value?.id === props.walk.initiatorPetId)

const statusLabel = computed(() => WALK_STATUS_LABEL[props.walk.status] ?? props.walk.status)
const statusTag = computed(() => WALK_STATUS_TAG[props.walk.status] ?? 'info')
const title = computed(() => props.walk.note || props.walk.location || '约遛邀约')
const timeText = computed(() =>
  props.walk.dateTime ? formatDate(props.walk.dateTime, 'YYYY-MM-DD HH:mm') : '',
)
</script>

<template>
  <div class="walk-card" data-test="walk-card">
    <div class="walk-card__row">
      <span class="walk-card__title">{{ title }}</span>
      <el-tag :type="statusTag" size="small">{{ statusLabel }}</el-tag>
    </div>
    <div class="walk-card__meta">
      🐶 发起：{{ initiatorPet.nickname
      }}<template v-if="initiatorPet.breed">（{{ initiatorPet.breed }}）</template>
      <template v-if="timeText"> · {{ timeText }}</template>
      <template v-if="walk.location"> · {{ walk.location }}</template>
      · 已报 {{ walk.signupCount ?? 0 }} / 上限 {{ walk.maxPets ?? 0 }}
    </div>
    <div class="walk-card__row walk-card__actions">
      <el-button
        v-if="walk.status === 'RECRUITING' && !isInitiator"
        data-test="signup"
        type="primary"
        size="small"
        @click="emit('signup')"
      >
        想参加
      </el-button>
      <el-button
        v-else-if="walk.status === 'SUCCESS' && isInitiator"
        data-test="checkin"
        type="primary"
        size="small"
        @click="emit('checkin')"
      >
        签到
      </el-button>
      <el-button data-test="detail" size="small" @click="emit('detail')">详情</el-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.walk-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(31 35 41 / 4%);
  padding: 14px;

  &__row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  &__title {
    font-weight: 600;
    margin-right: auto;
  }

  &__meta {
    margin-top: 4px;
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  &__actions {
    margin-top: 10px;
  }
}
</style>
