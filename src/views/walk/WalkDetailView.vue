<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { ElMessageBox } from 'element-plus'
import { walkApi } from '@/api/social/walk'
import { petApi } from '@/api/social/pet'
import { moderationApi } from '@/api/social/moderation'
import { useCurrentPetStore } from '@/stores/currentPet'
import { feedback } from '@/utils/feedback'
import { isWithinCheckinWindow } from '@/utils/walkForm'
import {
  SPECIES_EMOJI,
  WALK_SIGNUP_STATUS_LABEL,
  WALK_STATUS_LABEL,
  WALK_STATUS_TAG,
} from '@/constants/social'
import { formatDate } from '@/utils/format'
import type { PetSummary, PetVO, WalkMessageVO, WalkSignupVO, WalkVO } from '@/api/types/social'

const route = useRoute()
const { t } = useI18n()
const { currentPet } = storeToRefs(useCurrentPetStore())

const walkId = computed(() => Number(route.params.id))
const loading = ref(false)
const detail = ref<WalkVO | null>(null)
const initiatorPet = ref<PetSummary | null>(null)
const signupPets = ref<Record<number, PetSummary>>({})
const messageItems = ref<Array<{ message: WalkMessageVO; pet: PetSummary }>>([])
const messageText = ref('')
const sending = ref(false)
const actionBusy = ref(false)

const isInitiator = computed(
  () =>
    detail.value != null &&
    currentPet.value != null &&
    detail.value.initiatorPetId === currentPet.value.id,
)

const mySignup = computed<WalkSignupVO | null>(() => {
  const pet = currentPet.value
  if (!detail.value || !pet) return null
  return (
    detail.value.signups?.find(
      (signup) => signup.petId === pet.id && signup.status !== 'WITHDRAWN',
    ) ?? null
  )
})

const myConfirmed = computed(() => mySignup.value?.status === 'CONFIRMED')

const checkedIn = computed(() => {
  const pet = currentPet.value
  if (!detail.value || !pet) return false
  return detail.value.checkedInPetIds?.includes(pet.id) ?? false
})

const isParticipant = computed(() => isInitiator.value || myConfirmed.value)

const canSignup = computed(() => {
  const status = detail.value?.status
  return (
    (status === 'RECRUITING' || status === 'PENDING_CONFIRM') &&
    currentPet.value != null &&
    mySignup.value == null
  )
})

const canWithdraw = computed(() => {
  const status = detail.value?.status
  return mySignup.value != null && (status === 'PENDING_CONFIRM' || status === 'SUCCESS')
})

const canCheckin = computed(
  () =>
    detail.value?.status === 'SUCCESS' &&
    isParticipant.value &&
    !checkedIn.value &&
    currentPet.value != null,
)

const canCancel = computed(() => {
  const status = detail.value?.status
  return (
    isInitiator.value &&
    (status === 'RECRUITING' || status === 'PENDING_CONFIRM' || status === 'SUCCESS')
  )
})

const statusLabel = computed(() =>
  detail.value ? (WALK_STATUS_LABEL[detail.value.status] ?? detail.value.status) : '',
)
const statusTag = computed(() =>
  detail.value ? (WALK_STATUS_TAG[detail.value.status] ?? 'info') : 'info',
)
const timeText = computed(() =>
  detail.value?.dateTime ? formatDate(detail.value.dateTime, 'YYYY-MM-DD HH:mm') : '',
)
const title = computed(() => detail.value?.note || detail.value?.location || '约遛邀约')

onMounted(() => {
  void load()
})

function toSummary(pet: PetVO): PetSummary {
  return {
    id: pet.id,
    nickname: pet.nickname,
    species: pet.species,
    breed: pet.breed,
    avatarUrl: pet.avatarUrl,
  }
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const walk = await walkApi.get(walkId.value)
    detail.value = walk
    await resolvePets(walk)
  } catch {
    // http 层已提示（10003）
  } finally {
    loading.value = false
  }
}

async function resolvePets(walk: WalkVO): Promise<void> {
  try {
    initiatorPet.value = toSummary(await petApi.get(walk.initiatorPetId))
  } catch {
    initiatorPet.value = null
  }

  const map: Record<number, PetSummary> = {}
  for (const signup of walk.signups ?? []) {
    try {
      map[signup.petId] = toSummary(await petApi.get(signup.petId))
    } catch {
      // 解析失败跳过（10003）
    }
  }
  signupPets.value = map

  const list: Array<{ message: WalkMessageVO; pet: PetSummary }> = []
  for (const message of walk.messages ?? []) {
    try {
      list.push({ message, pet: toSummary(await petApi.get(message.petId)) })
    } catch {
      // 解析失败跳过（10003）
    }
  }
  messageItems.value = list
}

async function handleSignup(): Promise<void> {
  if (!detail.value || !currentPet.value) return
  actionBusy.value = true
  try {
    await walkApi.signup(detail.value.id, currentPet.value.id)
    feedback.success(t('walk.signupSuccess'))
    await load()
  } catch {
    // http 层已提示（40001 / 50003 / 50005）
  } finally {
    actionBusy.value = false
  }
}

async function handleCheckin(): Promise<void> {
  if (!detail.value || !currentPet.value) return
  if (!detail.value.dateTime || !isWithinCheckinWindow(detail.value.dateTime)) {
    feedback.warning(t('walk.checkinWindowHint'))
    return
  }
  actionBusy.value = true
  try {
    await walkApi.checkin(detail.value.id, currentPet.value.id)
    feedback.success(t('walk.checkinSuccess'))
    await load()
  } catch {
    // http 层已提示（50004 / 50007 / 50005）
  } finally {
    actionBusy.value = false
  }
}

async function handleWithdraw(): Promise<void> {
  if (!detail.value || !mySignup.value) return
  actionBusy.value = true
  try {
    await walkApi.withdrawSignup(detail.value.id, mySignup.value.id)
    feedback.success(t('walk.withdrawSuccess'))
    await load()
  } catch {
    // http 层已提示（50005 / 50007）
  } finally {
    actionBusy.value = false
  }
}

async function handleConfirm(signup: WalkSignupVO): Promise<void> {
  if (!detail.value) return
  actionBusy.value = true
  try {
    await walkApi.confirmSignup(detail.value.id, signup.id)
    feedback.success(t('walk.confirmSuccess'))
    await load()
  } catch {
    // http 层已提示（50005 / 50006）
  } finally {
    actionBusy.value = false
  }
}

async function handleCancel(): Promise<void> {
  if (!detail.value) return
  actionBusy.value = true
  try {
    await walkApi.cancel(detail.value.id)
    feedback.success(t('walk.cancelSuccess'))
    await load()
  } catch {
    // http 层已提示（50005 / 50006）
  } finally {
    actionBusy.value = false
  }
}

async function handleReport(): Promise<void> {
  if (!detail.value) return
  try {
    const result = await ElMessageBox.prompt(t('walk.reportReason'), t('walk.report'), {
      inputPlaceholder: t('walk.reportReasonPlaceholder'),
      confirmButtonText: t('common.confirm'),
      cancelButtonText: t('common.cancel'),
    })
    const reason = result.value?.trim()
    if (!reason) return
    await moderationApi.report({ targetType: 'WALK', targetId: detail.value.id, reason })
    feedback.success(t('walk.reportSuccess'))
  } catch {
    // 取消，或 http 层已提示（60001 / 10003）
  }
}

async function handleMessage(): Promise<void> {
  if (!detail.value || !currentPet.value) return
  const content = messageText.value.trim()
  if (!content) return
  sending.value = true
  try {
    const created = await walkApi.message(detail.value.id, {
      petId: currentPet.value.id,
      content,
    })
    const pet = await petApi.get(created.petId)
    messageItems.value.push({ message: created, pet: toSummary(pet) })
    messageText.value = ''
  } catch {
    // http 层已提示（10004）
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="page" data-test="walk-detail">
    <div class="page__title">{{ t('menu.walkDetail') }}</div>

    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!detail" :description="t('walk.loadFailed')" />
    <div v-else class="detail">
      <div class="detail__head">
        <span class="detail__title">{{ title }}</span>
        <el-tag :type="statusTag" size="small">{{ statusLabel }}</el-tag>
      </div>
      <div class="detail__meta">
        🐶 发起：{{ initiatorPet?.nickname ?? '—'
        }}<template v-if="initiatorPet?.breed">（{{ initiatorPet.breed }}）</template>
        <template v-if="timeText"> · {{ timeText }}</template>
        <template v-if="detail.city || detail.district">
          · {{ [detail.city, detail.district].filter(Boolean).join(' · ') }}</template
        >
        <template v-if="detail.location"> · {{ detail.location }}</template>
        · 已报 {{ detail.signupCount ?? 0 }} / 上限 {{ detail.maxPets ?? 0 }}
      </div>
      <div v-if="detail.note" class="detail__note">{{ detail.note }}</div>

      <div class="detail__actions">
        <el-button
          v-if="canSignup"
          type="primary"
          data-test="walk-signup"
          :loading="actionBusy"
          @click="handleSignup"
        >
          {{ t('walk.signup') }}
        </el-button>
        <el-button
          v-if="canCheckin"
          type="primary"
          data-test="walk-checkin"
          :loading="actionBusy"
          @click="handleCheckin"
        >
          {{ t('walk.checkin') }}
        </el-button>
        <span v-if="checkedIn && isParticipant" class="detail__checked" data-test="walk-checked">
          {{ t('walk.checkedIn') }}
        </span>
        <el-button
          v-if="canWithdraw"
          data-test="walk-withdraw"
          :loading="actionBusy"
          @click="handleWithdraw"
        >
          {{ t('walk.withdraw') }}
        </el-button>
        <el-button
          v-if="canCancel"
          type="danger"
          data-test="walk-cancel"
          :loading="actionBusy"
          @click="handleCancel"
        >
          {{ t('walk.cancel') }}
        </el-button>
        <el-button data-test="walk-report" @click="handleReport">{{ t('walk.report') }}</el-button>
      </div>

      <div v-if="detail.signups?.length" class="detail__signups" data-test="walk-signups">
        <div class="detail__section-title">{{ t('walk.signups') }}</div>
        <div
          v-for="signup in detail.signups"
          :key="signup.id"
          class="signup"
          :data-test="`walk-signup-${signup.id}`"
        >
          <span class="signup__pet">{{
            signupPets[signup.petId]?.nickname ?? `宠物${signup.petId}`
          }}</span>
          <span class="signup__status">{{
            WALK_SIGNUP_STATUS_LABEL[signup.status] ?? signup.status
          }}</span>
          <el-button
            v-if="isInitiator && signup.status === 'SIGNED'"
            size="small"
            type="primary"
            :data-test="`walk-confirm-${signup.id}`"
            :loading="actionBusy"
            @click="handleConfirm(signup)"
          >
            {{ t('walk.confirm') }}
          </el-button>
        </div>
      </div>

      <div class="detail__messages">
        <div class="detail__section-title">{{ t('walk.messages') }}</div>
        <div class="detail__composer">
          <el-input
            v-model="messageText"
            type="textarea"
            :rows="2"
            data-test="walk-message-input"
            :placeholder="t('walk.messagePlaceholder')"
          />
          <el-button
            type="primary"
            data-test="walk-message-send"
            :loading="sending"
            :disabled="!currentPet"
            @click="handleMessage"
          >
            {{ t('walk.send') }}
          </el-button>
        </div>
        <div
          v-for="item in messageItems"
          :key="item.message.id"
          class="message"
          :data-test="`walk-message-${item.message.id}`"
        >
          <div class="message__avatar">{{ SPECIES_EMOJI[item.pet.species] ?? '🐾' }}</div>
          <div class="message__body">
            <div class="message__head">
              <span class="message__author">{{ item.pet.nickname }}</span>
              <span class="message__time">{{
                item.message.createdAt ? formatDate(item.message.createdAt, 'MM-DD HH:mm') : ''
              }}</span>
            </div>
            <div class="message__content">{{ item.message.content }}</div>
          </div>
        </div>
        <el-empty v-if="messageItems.length === 0" :description="t('walk.noMessages')" />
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

.detail {
  max-width: 640px;

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__title {
    font-size: 18px;
    font-weight: 600;
  }

  &__meta {
    margin-top: 6px;
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  &__note {
    margin-top: 8px;
    color: var(--el-text-color-regular);
    font-size: 14px;
  }

  &__actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin: 16px 0;
  }

  &__checked {
    color: var(--el-color-success);
    font-size: 13px;
    align-self: center;
  }

  &__section-title {
    font-weight: 600;
    margin-bottom: 8px;
  }

  &__signups {
    margin-bottom: 16px;
  }

  &__composer {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin-bottom: 12px;

    :deep(.el-textarea) {
      flex: 1;
    }
  }
}

.signup {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &__status {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}

.message {
  display: flex;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &__avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 2px;
  }

  &__author {
    font-weight: 600;
    font-size: 13px;
  }

  &__time {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__content {
    font-size: 14px;
  }
}
</style>
