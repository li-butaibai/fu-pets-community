<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { followApi } from '@/api/social/follow'
import { useCurrentPetStore } from '@/stores/currentPet'
import { SPECIES_EMOJI, SPECIES_LABEL } from '@/constants/social'
import { feedback } from '@/utils/feedback'
import type { PetSummary } from '@/api/types/social'

const props = defineProps<{ mode: 'following' | 'followers' }>()

const { t } = useI18n()
const currentPetStore = useCurrentPetStore()
const { currentPet } = storeToRefs(currentPetStore)

const pets = ref<PetSummary[]>([])
const loading = ref(false)
const unFollowingId = ref<number | null>(null)

const isFollowing = computed(() => props.mode === 'following')
const title = computed(() => (isFollowing.value ? t('menu.myFollowing') : t('menu.myFollowers')))
const emptyText = computed(() =>
  isFollowing.value ? t('follow.emptyFollowing') : t('follow.emptyFollowers'),
)
const currentPetText = computed(() => {
  const pet = currentPet.value
  if (!pet) return ''
  const label = SPECIES_LABEL[pet.species] ?? ''
  return pet.breed ? `${pet.nickname}（${label} · ${pet.breed}）` : `${pet.nickname}（${label}）`
})

async function load(): Promise<void> {
  if (!currentPet.value) {
    pets.value = []
    return
  }
  loading.value = true
  try {
    pets.value = isFollowing.value
      ? await followApi.following(currentPet.value.id)
      : await followApi.followers(currentPet.value.id)
  } catch {
    pets.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function handleUnfollow(pet: PetSummary): Promise<void> {
  if (!currentPet.value || unFollowingId.value != null) return
  unFollowingId.value = pet.id
  try {
    await followApi.unfollow(pet.id, currentPet.value.id)
    pets.value = pets.value.filter((item) => item.id !== pet.id)
    feedback.success(t('pet.unfollowSuccess'))
  } catch {
    // http 层已提示
  } finally {
    unFollowingId.value = null
  }
}
</script>

<template>
  <div class="page" data-test="follow-list">
    <div class="page__title">{{ title }}</div>
    <div v-if="!currentPet" class="hint" data-test="no-current-pet">
      {{ t('follow.noCurrentPet') }}
    </div>
    <div v-else-if="currentPetText" class="hint">{{ currentPetText }}</div>
    <el-skeleton v-if="loading" :rows="3" animated />
    <el-empty v-else-if="pets.length === 0" :description="emptyText" />
    <div v-else class="list">
      <div v-for="pet in pets" :key="pet.id" class="item" data-test="follow-item">
        <div class="item__avatar">
          <img v-if="pet.avatarUrl" :src="pet.avatarUrl" :alt="pet.nickname" />
          <span v-else>{{ SPECIES_EMOJI[pet.species] ?? '🐾' }}</span>
        </div>
        <div class="item__main">
          <div class="item__name">
            {{ pet.nickname }}
            <span class="item__badge">{{ SPECIES_LABEL[pet.species] }}</span>
          </div>
        </div>
        <el-button
          v-if="isFollowing"
          data-test="unfollow"
          size="small"
          :loading="unFollowingId === pet.id"
          @click="handleUnfollow(pet)"
        >
          {{ t('pet.followed') }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  &__title {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 16px;
  }
}

.hint {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 12px;
}

.list {
  max-width: 640px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 4px 16px;
}

.item {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &:last-child {
    border-bottom: none;
  }

  &__avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    flex-shrink: 0;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-size: 14px;
    font-weight: 600;
  }

  &__badge {
    margin-left: 6px;
    font-size: 12px;
    font-weight: 400;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 10px;
    padding: 1px 8px;
  }
}
</style>
