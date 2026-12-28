import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { notificationApi } from '@/api/social/notification'
import type { NotificationVO } from '@/api/types/social'

/** 通知中心共享状态：顶栏铃铛未读数与列表页共用同一份列表，已读后即时同步。 */
export const useNotificationStore = defineStore('notification', () => {
  const notifications = ref<NotificationVO[]>([])
  const loading = ref(false)

  const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length)

  async function load(): Promise<void> {
    loading.value = true
    try {
      notifications.value = await notificationApi.list()
    } finally {
      loading.value = false
    }
  }

  /** 标记已读（后端幂等）；成功后本地同步该条状态，铃铛未读数随之更新。 */
  async function markRead(id: number): Promise<void> {
    await notificationApi.markRead(id)
    const target = notifications.value.find((item) => item.id === id)
    if (target) target.read = true
  }

  return { notifications, unreadCount, loading, load, markRead }
})
