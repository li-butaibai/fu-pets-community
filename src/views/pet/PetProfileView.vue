<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { petApi } from '@/api/social/pet'
import { followApi } from '@/api/social/follow'
import { moderationApi } from '@/api/social/moderation'
import { useCurrentPetStore } from '@/stores/currentPet'
import { SPECIES_LABEL, SPECIES_EMOJI, GENDER_LABEL } from '@/constants/social'
import { feedback } from '@/utils/feedback'
import { pickPreservedFields } from '@/utils/petForm'
import { agePartsFromBirthday } from '@/utils/age'
import { petLevelBlockPayload, accountLevelBlockPayload } from '@/utils/block'
import ReportDialog from '@/components/business/ReportDialog.vue'
import type { BlockVO, PetSummary, PetVO } from '@/api/types/social'

type FollowUiStatus = 'NONE' | 'FOLLOWING' | 'PENDING'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const currentPetStore = useCurrentPetStore()
const { currentPet } = storeToRefs(currentPetStore)

const pet = ref<PetVO | null>(null)
const loading = ref(false)
const switching = ref(false)
const togglingApproval = ref(false)
const mineIds = ref<number[]>([])
const followStatus = ref<FollowUiStatus>('NONE')
const followLoading = ref(false)
const blocked = ref<BlockVO | null>(null)
const blocking = ref(false)

const petId = computed(() => Number(route.params.id))
const isCurrent = computed(() => pet.value != null && pet.value.id === currentPet.value?.id)
const isMine = computed(() => pet.value != null && mineIds.value.includes(pet.value.id))
const accountBlockPayload = computed(() =>
  pet.value ? accountLevelBlockPayload(pet.value.ownerId) : null,
)

const speciesEmoji = computed(() => (pet.value ? (SPECIES_EMOJI[pet.value.species] ?? '🐾') : '🐾'))
const speciesText = computed(() => {
  if (!pet.value) return ''
  const label = SPECIES_LABEL[pet.value.species] ?? ''
  return pet.value.breed ? `${label} · ${pet.value.breed}` : label
})
const ageText = computed(() => {
  const birthday = pet.value?.birthday
  if (!birthday) return ''
  const parts = agePartsFromBirthday(birthday)
  if (!parts) return ''
  if (parts.years > 0 && parts.months > 0) {
    return t('pet.ageYearsMonths', { years: parts.years, months: parts.months })
  }
  if (parts.years > 0) return t('pet.ageYears', { years: parts.years })
  if (parts.months > 0) return t('pet.ageMonths', { months: parts.months })
  return t('pet.ageUnderMonth')
})
const metaText = computed(() => {
  if (!pet.value) return ''
  const parts: string[] = []
  if (ageText.value) parts.push(ageText.value)
  if (pet.value.gender) parts.push(GENDER_LABEL[pet.value.gender] ?? pet.value.gender)
  if (pet.value.city) parts.push(pet.value.city)
  return parts.join(' · ')
})
const privateText = computed(() => {
  if (!pet.value) return ''
  const parts: string[] = []
  if (pet.value.neuterVaccine) parts.push(pet.value.neuterVaccine)
  if (pet.value.weight != null) parts.push(`${pet.value.weight}kg`)
  if (pet.value.adoption) parts.push(pet.value.adoption)
  return parts.join(' · ')
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const [profile, mine] = await Promise.all([petApi.get(petId.value), petApi.listMine()])
    pet.value = profile
    mineIds.value = mine.map((item) => item.id)
    await refreshFollowStatus()
  } catch {
    // http 层已提示（10003 等）
  } finally {
    loading.value = false
  }
}

/** 查询目标宠物与当前宠物的关注状态；REJECTED 与 NONE 均回落到「关注」入口（无「已拒绝」展示态）。 */
async function refreshFollowStatus(): Promise<void> {
  if (!pet.value || !currentPet.value || pet.value.id === currentPet.value.id) {
    followStatus.value = 'NONE'
    return
  }
  try {
    const result = await followApi.followStatus(pet.value.id, currentPet.value.id)
    followStatus.value =
      result.status === 'FOLLOWING' || result.status === 'PENDING' ? result.status : 'NONE'
  } catch {
    followStatus.value = 'NONE'
  }
}

onMounted(load)

function toSummary(value: PetVO): PetSummary {
  return {
    id: value.id,
    nickname: value.nickname,
    species: value.species,
    breed: value.breed,
    avatarUrl: value.avatarUrl,
  }
}

async function handleSetCurrent(): Promise<void> {
  if (!pet.value || isCurrent.value) return
  switching.value = true
  try {
    const switched = await petApi.switchCurrent(pet.value.id)
    currentPetStore.setCurrentPet(toSummary(switched))
    feedback.success(t('pet.setCurrentSuccess'))
  } catch {
    // http 层已提示
  } finally {
    switching.value = false
  }
}

async function handleApprovalToggle(value: string | number | boolean): Promise<void> {
  if (!pet.value) return
  const next = Boolean(value)
  togglingApproval.value = true
  try {
    const payload = {
      ...pickPreservedFields(pet.value),
      species: pet.value.species,
      nickname: pet.value.nickname,
      avatarUrl: pet.value.avatarUrl ?? '',
      breed: pet.value.breed,
      gender: pet.value.gender,
      birthday: pet.value.birthday,
      intro: pet.value.intro,
      followRequiresApproval: next,
    }
    pet.value = await petApi.update(pet.value.id, payload)
    feedback.success(t('pet.saveSuccess'))
  } catch {
    // http 层已提示
  } finally {
    togglingApproval.value = false
  }
}

async function handleDelete(): Promise<void> {
  if (!pet.value) return
  const ok = await feedback.confirm(t('pet.deleteConfirm'))
  if (!ok) return
  const deletingCurrent = isCurrent.value
  try {
    await petApi.remove(pet.value.id, deletingCurrent)
    if (deletingCurrent) currentPetStore.clearCurrentPet()
    feedback.success(t('pet.deleteSuccess'))
    void router.push('/me')
  } catch {
    // http 层已提示（20007 当前宠物不能删除）
  }
}

function goEdit(): void {
  void router.push(`/pets/${pet.value?.id}/edit`)
}

async function handleFollow(): Promise<void> {
  if (!pet.value) return
  if (!currentPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  followLoading.value = true
  try {
    const result = await followApi.follow(pet.value.id, currentPet.value.id)
    followStatus.value = result.status === 'PENDING' ? 'PENDING' : 'FOLLOWING'
    feedback.success(t('pet.followSuccess'))
  } catch {
    // http 层已提示（40001 无法互动该宠物）
  } finally {
    followLoading.value = false
  }
}

async function handleUnfollow(): Promise<void> {
  if (!pet.value || !currentPet.value) return
  followLoading.value = true
  try {
    await followApi.unfollow(pet.value.id, currentPet.value.id)
    followStatus.value = 'NONE'
    feedback.success(t('pet.unfollowSuccess'))
  } catch {
    // http 层已提示
  } finally {
    followLoading.value = false
  }
}

async function handleBlockCommand(command: string): Promise<void> {
  if (!pet.value) return
  const payload = command === 'PET' ? petLevelBlockPayload(pet.value.id) : accountBlockPayload.value
  if (!payload) return
  blocking.value = true
  try {
    blocked.value = await moderationApi.block(payload)
    feedback.success(t('block.blockSuccess'))
  } catch {
    // http 层已提示（60002 已拉黑或对象不存在）
  } finally {
    blocking.value = false
  }
}

async function handleUnblock(): Promise<void> {
  if (!blocked.value) return
  const id = blocked.value.id
  blocking.value = true
  try {
    await moderationApi.unblock(id)
    blocked.value = null
    feedback.success(t('block.unblockSuccess'))
  } catch {
    // http 层已提示（10003/10002）
  } finally {
    blocking.value = false
  }
}
</script>

<template>
  <div class="page" data-test="pet-profile">
    <div class="page__title">{{ t('pet.petProfile') }}</div>
    <el-skeleton v-if="loading" :rows="4" animated />
    <template v-else-if="pet">
      <el-card class="profile" shadow="never">
        <div class="profile__head">
          <div class="profile__avatar">
            <img v-if="pet.avatarUrl" :src="pet.avatarUrl" :alt="pet.nickname" />
            <span v-else>{{ speciesEmoji }}</span>
          </div>
          <div class="profile__main">
            <div class="profile__title-row">
              <span class="profile__name" data-test="pet-name">{{ pet.nickname }}</span>
              <span class="profile__badge">{{ speciesText }}</span>
              <span v-if="isCurrent" class="profile__badge profile__badge--current">
                {{ t('pet.current') }}
              </span>
            </div>
            <div v-if="metaText" class="profile__meta">{{ metaText }}</div>
            <div v-if="pet.intro" class="profile__intro">{{ pet.intro }}</div>
            <div v-if="privateText" class="profile__private">{{ privateText }}</div>

            <!-- 他人视角：只读 + 关注/拉黑 -->
            <div v-if="!isMine" class="profile__actions">
              <el-button
                v-if="followStatus === 'FOLLOWING'"
                data-test="follow"
                :loading="followLoading"
                @click="handleUnfollow"
              >
                {{ t('pet.followed') }}
              </el-button>
              <el-button v-else-if="followStatus === 'PENDING'" data-test="follow" disabled>
                {{ t('pet.applied') }}
              </el-button>
              <el-button
                v-else
                data-test="follow"
                type="primary"
                :loading="followLoading"
                @click="handleFollow"
              >
                {{ t('pet.follow') }}
              </el-button>
              <el-button
                v-if="blocked"
                data-test="unblock"
                type="danger"
                plain
                :loading="blocking"
                @click="handleUnblock"
              >
                {{ t('block.unblock') }}
              </el-button>
              <el-dropdown v-else trigger="click" @command="handleBlockCommand">
                <el-button data-test="block" :loading="blocking">{{ t('block.block') }}</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="PET">{{ t('block.blockPet') }}</el-dropdown-item>
                    <el-dropdown-item command="ACCOUNT" :disabled="accountBlockPayload === null">
                      {{ t('block.blockAccount') }}
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
              <ReportDialog target-type="PET" :target-id="pet.id" />
            </div>

            <!-- 主人视角：编辑/删除/设为当前 -->
            <div v-else class="profile__actions">
              <el-button type="primary" @click="goEdit">{{ t('common.edit') }}</el-button>
              <el-button
                v-if="!isCurrent"
                data-test="set-current"
                :loading="switching"
                @click="handleSetCurrent"
              >
                {{ t('pet.setCurrent') }}
              </el-button>
              <el-button v-else disabled>{{ t('pet.current') }}</el-button>
              <el-button type="danger" plain @click="handleDelete">{{
                t('common.delete')
              }}</el-button>
            </div>
          </div>
        </div>
        <div v-if="isMine" class="profile__approval">
          <span>{{ t('pet.followRequiresApproval') }}</span>
          <el-switch
            :model-value="Boolean(pet.followRequiresApproval)"
            :loading="togglingApproval"
            @change="handleApprovalToggle"
          />
        </div>
      </el-card>
      <el-card v-if="pet.album?.length" class="profile__album" shadow="never">
        <div class="page__section">{{ t('pet.album') }}</div>
        <div class="profile__album-grid">
          <el-image
            v-for="(url, index) in pet.album"
            :key="index"
            :src="url"
            fit="cover"
            class="profile__album-item"
          />
        </div>
      </el-card>
    </template>
  </div>
</template>

<style scoped lang="scss">
.page {
  &__title {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 16px;
  }

  &__section {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 12px;
  }
}

.profile {
  max-width: 640px;
  margin-bottom: 16px;

  &__head {
    display: flex;
    gap: 16px;
  }

  &__avatar {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 40px;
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

  &__title-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  &__name {
    font-size: 18px;
    font-weight: 600;
  }

  &__badge {
    font-size: 12px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 10px;
    padding: 1px 8px;

    &--current {
      color: var(--el-color-success);
      background: var(--el-color-success-light-9);
    }
  }

  &__meta {
    font-size: 13px;
    color: var(--el-text-color-secondary);
    margin-bottom: 8px;
  }

  &__intro {
    margin-bottom: 8px;
  }

  &__private {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
    align-items: center;
  }

  &__approval {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--el-border-color-light);
  }

  &__album-grid {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  &__album-item {
    width: 96px;
    height: 96px;
    border-radius: 6px;
  }
}
</style>
