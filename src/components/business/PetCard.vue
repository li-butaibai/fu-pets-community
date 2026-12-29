<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PetSummary } from '@/api/types/social'
import { SPECIES_EMOJI, SPECIES_LABEL } from '@/constants/social'

const props = defineProps<{ pet: PetSummary; current?: boolean }>()

const emit = defineEmits<{ (e: 'click'): void }>()

const { t } = useI18n()

const avatarEmoji = computed(() => SPECIES_EMOJI[props.pet.species] ?? '🐾')
const speciesText = computed(() => {
  const label = SPECIES_LABEL[props.pet.species] ?? ''
  return props.pet.breed ? `${label} · ${props.pet.breed}` : label
})
</script>

<template>
  <div
    class="pet-card"
    :class="{ 'pet-card--current': current }"
    data-test="pet-card"
    @click="emit('click')"
  >
    <div class="pet-card__avatar">
      <img v-if="pet.avatarUrl" :src="pet.avatarUrl" :alt="pet.nickname" />
      <span v-else>{{ avatarEmoji }}</span>
    </div>
    <div class="pet-card__name">
      {{ pet.nickname }}
      <span v-if="current" class="pet-card__badge">{{ t('pet.current') }}</span>
    </div>
    <div class="pet-card__species">{{ speciesText }}</div>
  </div>
</template>

<style scoped lang="scss">
.pet-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(31 35 41 / 4%);
  padding: 14px;
  text-align: center;
  cursor: pointer;

  &:hover {
    border-color: var(--el-color-primary);
  }

  &--current {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__avatar {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    margin: 0 auto 8px;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__name {
    font-weight: 600;
    margin-bottom: 2px;
  }

  &__badge {
    margin-left: 4px;
    font-size: 12px;
    font-weight: 400;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 10px;
    padding: 1px 8px;
    vertical-align: middle;
  }

  &__species {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
</style>
