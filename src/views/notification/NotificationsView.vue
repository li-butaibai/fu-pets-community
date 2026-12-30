<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useNotificationStore } from '@/stores/notification'
import { followApi } from '@/api/social/follow'
import { feedback } from '@/utils/feedback'
import { formatDate } from '@/utils/format'
import { NOTIFICATION_TYPE_LABEL, NOTIFICATION_TYPE_EMOJI } from '@/constants/social'
import type { NotificationVO } from '@/api/types/social'

const router = useRouter()
const { t } = useI18n()
const store = useNotificationStore()
const { notifications, loading } = storeToRefs(store)

/** 正在处理的关注请求通知 id（同意/拒绝按钮加载态）。 */
const actingId = ref<number | null>(null)

onMounted(() => {
  void store.load()
})

function isFollowRequest(item: NotificationVO): boolean {
  return item.type === 'FOLLOW_REQUEST'
}

function timeText(item: NotificationVO): string {
  return item.createdAt ? formatDate(item.createdAt, 'MM-DD HH:mm') : ''
}

/** 关联对象跳转目标：仅在目标前端路由已存在时返回。 */
function targetRoute(item: NotificationVO): string | null {
  if (item.refId == null) return null
  if (item.refType === 'PET') return `/pets/${item.refId}`
  if (item.refType === 'POST') return `/posts/${item.refId}`
  if (item.refType === 'WALK') return `/walk/${item.refId}`
  return null
}

async function handleRead(item: NotificationVO): Promise<void> {
  if (!item.read) {
    try {
      await store.markRead(item.id)
    } catch {
      // http 层已提示
    }
  }
  const route = targetRoute(item)
  if (route) void router.push(route)
}

async function handleRequest(item: NotificationVO, action: 'approve' | 'reject'): Promise<void> {
  if (item.refId == null || actingId.value != null) return
  actingId.value = item.id
  try {
    if (action === 'approve') await followApi.approveRequest(item.refId)
    else await followApi.rejectRequest(item.refId)
    feedback.success(action === 'approve' ? t('notification.approved') : t('notification.rejected'))
    await store.markRead(item.id)
  } catch {
    // http 层已提示（10002/10003）
  } finally {
    actingId.value = null
  }
}
</script>

<template>
  <div class="page" data-test="notifications">
    <div class="page__title">{{ t('menu.notifications') }}</div>
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="notifications.length === 0" :description="t('notification.empty')" />
    <div v-else class="list">
      <div
        v-for="item in notifications"
        :key="item.id"
        class="item"
        :class="{ 'item--unread': !item.read }"
        :data-test="`notice-${item.id}`"
        @click="handleRead(item)"
      >
        <div class="item__avatar">{{ NOTIFICATION_TYPE_EMOJI[item.type] ?? '🔔' }}</div>
        <div class="item__body">
          <div class="item__text">{{ NOTIFICATION_TYPE_LABEL[item.type] ?? item.type }}</div>
          <div class="item__time">{{ timeText(item) }}</div>
          <div v-if="isFollowRequest(item)" class="item__actions" @click.stop>
            <el-button
              size="small"
              type="primary"
              data-test="approve"
              :loading="actingId === item.id"
              @click="handleRequest(item, 'approve')"
            >
              {{ t('notification.approve') }}
            </el-button>
            <el-button
              size="small"
              data-test="reject"
              :disabled="actingId != null && actingId !== item.id"
              @click="handleRequest(item, 'reject')"
            >
              {{ t('notification.reject') }}
            </el-button>
          </div>
        </div>
        <span v-if="!item.read" class="item__dot" data-test="unread-dot" />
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

.list {
  max-width: 640px;
  padding: 4px 16px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}

.item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
  cursor: pointer;

  &:last-child {
    border-bottom: none;
  }

  &--unread {
    background: var(--el-color-primary-light-9);
    margin: 0 -16px;
    padding-left: 16px;
    padding-right: 16px;
  }

  &__avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__text {
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  &--unread &__text {
    font-weight: 600;
  }

  &__time {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-top: 2px;
  }

  &__actions {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--el-color-primary);
    margin-top: 6px;
    flex-shrink: 0;
  }
}
</style>
