<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { walkApi } from '@/api/social/walk'
import { petApi } from '@/api/social/pet'
import { useCurrentPetStore } from '@/stores/currentPet'
import { feedback } from '@/utils/feedback'
import { isWithinCheckinWindow } from '@/utils/walkForm'
import WalkCard from '@/components/business/WalkCard.vue'
import type { PetSummary, WalkVO } from '@/api/types/social'

interface WalkItem {
  walk: WalkVO
  initiatorPet: PetSummary
}

const router = useRouter()
const { t } = useI18n()
const { currentPet } = storeToRefs(useCurrentPetStore())

const items = ref<WalkItem[]>([])
const loading = ref(false)
const regionFilter = ref('')
const timeFilter = ref<'ALL' | 'TODAY' | 'WEEK'>('ALL')

const canCreate = computed(() => currentPet.value?.species === 'DOG')

const timeOptions = computed(() => [
  { value: 'ALL' as const, label: t('walk.filterTimeAll') },
  { value: 'TODAY' as const, label: t('walk.filterToday') },
  { value: 'WEEK' as const, label: t('walk.filterThisWeek') },
])

/** 位置筛选选项：从已加载邀约里取唯一「城市 · 区域」。 */
const regionOptions = computed(() => {
  const seen = new Set<string>()
  const options: string[] = []
  for (const item of items.value) {
    const { city, district } = item.walk
    const label = [city, district].filter(Boolean).join(' · ')
    if (label && !seen.has(label)) {
      seen.add(label)
      options.push(label)
    }
  }
  return options
})

const filteredItems = computed(() => {
  const now = new Date()
  return items.value.filter((item) => {
    const { city, district, dateTime } = item.walk
    if (regionFilter.value) {
      const label = [city, district].filter(Boolean).join(' · ')
      if (label !== regionFilter.value) return false
    }
    if (timeFilter.value === 'ALL' || !dateTime) return true
    const d = new Date(dateTime)
    if (timeFilter.value === 'TODAY') {
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      )
    }
    const day = now.getDay() || 7
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day - 1))
    weekStart.setHours(0, 0, 0, 0)
    return d >= weekStart
  })
})

onMounted(() => {
  void load()
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const walks = await walkApi.list()
    items.value = await resolveInitiators(walks)
  } catch {
    // http 层已提示
  } finally {
    loading.value = false
  }
}

/** 后端只回 initiatorPetId，逐个解析发起宠物组装展示模型（同 S05/S07 解析作者模式）。 */
async function resolveInitiators(walks: WalkVO[]): Promise<WalkItem[]> {
  const result: WalkItem[] = []
  for (const walk of walks) {
    try {
      const pet = await petApi.get(walk.initiatorPetId)
      result.push({
        walk,
        initiatorPet: {
          id: pet.id,
          nickname: pet.nickname,
          species: pet.species,
          breed: pet.breed,
          avatarUrl: pet.avatarUrl,
        },
      })
    } catch {
      // 发起宠物解析失败（10003）跳过该条，http 层已提示
    }
  }
  return result
}

function goCreate(): void {
  void router.push('/walk/create')
}

function openDetail(walk: WalkVO): void {
  void router.push(`/walk/${walk.id}`)
}

async function handleSignup(walk: WalkVO): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('walk.needCurrentPet'))
    return
  }
  try {
    await walkApi.signup(walk.id, currentPet.value.id)
    feedback.success(t('walk.signupSuccess'))
    await load()
  } catch {
    // http 层已提示（40001 / 50003 / 50005）
  }
}

async function handleCheckin(walk: WalkVO): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('walk.needCurrentPet'))
    return
  }
  if (!walk.dateTime || !isWithinCheckinWindow(walk.dateTime)) {
    feedback.warning(t('walk.checkinWindowHint'))
    return
  }
  try {
    await walkApi.checkin(walk.id, currentPet.value.id)
    feedback.success(t('walk.checkinSuccess'))
    await load()
  } catch {
    // http 层已提示（50004 / 50007 / 50005）
  }
}
</script>

<template>
  <div class="page" data-test="walk">
    <div class="page__title">{{ t('menu.walk') }}</div>

    <el-skeleton v-if="loading && items.length === 0" :rows="3" animated />

    <div v-else class="walk">
      <div class="walk__toolbar">
        <el-select
          v-model="regionFilter"
          data-test="walk-filter-region"
          :placeholder="t('walk.filterRegionAll')"
          clearable
          class="walk__filter-region"
        >
          <el-option :value="''" :label="t('walk.filterRegionAll')" />
          <el-option
            v-for="option in regionOptions"
            :key="option"
            :value="option"
            :label="option"
          />
        </el-select>
        <el-select v-model="timeFilter" data-test="walk-filter-time" class="walk__filter-time">
          <el-option
            v-for="option in timeOptions"
            :key="option.value"
            :value="option.value"
            :label="option.label"
          />
        </el-select>
        <span class="walk__spacer" />
        <el-button v-if="canCreate" type="primary" data-test="walk-create" @click="goCreate">
          {{ t('walk.create') }}
        </el-button>
      </div>

      <div v-if="filteredItems.length" class="walk__list" data-test="walk-list">
        <WalkCard
          v-for="item in filteredItems"
          :key="item.walk.id"
          :walk="item.walk"
          :initiator-pet="item.initiatorPet"
          @signup="handleSignup(item.walk)"
          @checkin="handleCheckin(item.walk)"
          @detail="openDetail(item.walk)"
        />
      </div>
      <el-empty v-else data-test="walk-empty" :description="t('walk.noWalks')" />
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

.walk {
  max-width: 640px;

  &__toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  &__filter-region {
    width: 180px;
  }

  &__filter-time {
    width: 120px;
  }

  &__spacer {
    flex: 1;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
}
</style>
