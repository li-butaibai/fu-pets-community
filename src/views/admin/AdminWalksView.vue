<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/social/admin'
import { userApi } from '@/api/user'
import { WALK_STATUS_LABEL, WALK_STATUS_TAG } from '@/constants/social'
import { formatDate } from '@/utils/format'
import type { AdminWalkListParams, AdminWalkVO, WalkStatus } from '@/api/types/social'

interface WalkItem {
  walk: AdminWalkVO
  initiatorLabel: string
}

const router = useRouter()
const { t } = useI18n()

const items = ref<WalkItem[]>([])
const loading = ref(false)
const keyword = ref('')
const initiator = ref('')
const region = ref('')
const status = ref<WalkStatus | undefined>(undefined)
const timeRange = ref<[string, string] | null>(null)

const statusOptions = Object.entries(WALK_STATUS_LABEL).map(([value, label]) => ({
  value: value as WalkStatus,
  label,
}))

onMounted(() => {
  void load()
})

function buildParams(): AdminWalkListParams {
  const params: AdminWalkListParams = {}
  if (keyword.value.trim()) params.keyword = keyword.value.trim()
  if (initiator.value.trim()) params.initiator = initiator.value.trim()
  if (region.value.trim()) params.region = region.value.trim()
  if (status.value) params.status = status.value
  if (timeRange.value?.length === 2) {
    params.from = timeRange.value[0]
    params.to = timeRange.value[1]
  }
  return params
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const walks = await adminApi.listWalks(buildParams())
    items.value = await resolveInitiators(walks)
  } catch {
    // http 层已提示（70001 / 10004）
  } finally {
    loading.value = false
  }
}

/** 后端只回 initiatorOwnerId，逐个解析主人 username/phone 组装展示模型；失败降级宠物 id。 */
async function resolveInitiators(walks: AdminWalkVO[]): Promise<WalkItem[]> {
  const result: WalkItem[] = []
  // 顺序解析：userApi.get 带 dedupe，并发同 URL 会互相取消，这里逐条 await（对齐 S09 模式）。
  for (const walk of walks) {
    result.push({ walk, initiatorLabel: await resolveInitiator(walk) })
  }
  return result
}

async function resolveInitiator(walk: AdminWalkVO): Promise<string> {
  const ownerId = walk.initiatorOwnerId
  if (ownerId != null) {
    try {
      const user = await userApi.get(ownerId)
      const label = [user.username, user.phone].filter(Boolean).join(' / ')
      if (label) return label
    } catch {
      // http 层已提示，降级
    }
  }
  return `宠物#${walk.initiatorPetId}`
}

function search(): void {
  void load()
}

function reset(): void {
  keyword.value = ''
  initiator.value = ''
  region.value = ''
  status.value = undefined
  timeRange.value = null
  void load()
}

function openDetail(walk: AdminWalkVO): void {
  void router.push(`/walk/${walk.id}`)
}

function walkTitle(walk: AdminWalkVO): string {
  return walk.note || walk.location || '约遛邀约'
}

function regionLabel(walk: AdminWalkVO): string {
  return [walk.city, walk.district].filter(Boolean).join('') || '-'
}

function timeText(dateTime?: string): string {
  return dateTime ? formatDate(dateTime, 'YYYY-MM-DD HH:mm') : '-'
}

function statusLabel(value: WalkStatus): string {
  return WALK_STATUS_LABEL[value] ?? value
}

function statusTag(value: WalkStatus): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  return WALK_STATUS_TAG[value] ?? 'info'
}
</script>

<template>
  <div class="page" data-test="admin-walks">
    <div class="page__title">{{ t('menu.adminWalks') }}</div>

    <div class="admin-toolbar">
      <el-input
        v-model="keyword"
        data-test="admin-walks-search"
        :placeholder="t('admin.searchPlaceholder')"
        clearable
        @keyup.enter="search"
      />
      <el-input
        v-model="initiator"
        data-test="admin-walks-initiator"
        :placeholder="t('admin.initiatorPlaceholder')"
        clearable
        @keyup.enter="search"
      />
      <el-input
        v-model="region"
        data-test="admin-walks-region"
        :placeholder="t('admin.regionPlaceholder')"
        clearable
        @keyup.enter="search"
      />
      <el-select
        v-model="status"
        data-test="admin-walks-status"
        :placeholder="t('admin.status')"
        clearable
        class="admin-toolbar__select"
      >
        <el-option
          v-for="opt in statusOptions"
          :key="opt.value"
          :value="opt.value"
          :label="opt.label"
        />
      </el-select>
      <el-date-picker
        v-model="timeRange"
        data-test="admin-walks-time"
        type="datetimerange"
        value-format="YYYY-MM-DDTHH:mm:ss"
        :start-placeholder="t('admin.timeFrom')"
        :end-placeholder="t('admin.timeTo')"
      />
      <el-button type="primary" data-test="admin-walks-submit" @click="search">
        {{ t('common.search') }}
      </el-button>
      <el-button data-test="admin-walks-reset" @click="reset">{{ t('common.reset') }}</el-button>
    </div>

    <el-skeleton v-if="loading && items.length === 0" :rows="3" animated />

    <table v-else-if="items.length" class="admin-table">
      <thead>
        <tr>
          <th>{{ t('admin.walk') }}</th>
          <th>{{ t('admin.initiator') }}</th>
          <th>{{ t('admin.region') }}</th>
          <th>{{ t('admin.dateTime') }}</th>
          <th>{{ t('common.status') }}</th>
          <th>{{ t('common.actions') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.walk.id" data-test="admin-walks-row">
          <td>{{ walkTitle(item.walk) }}</td>
          <td>{{ item.initiatorLabel }}</td>
          <td>{{ regionLabel(item.walk) }}</td>
          <td>{{ timeText(item.walk.dateTime) }}</td>
          <td>
            <el-tag :type="statusTag(item.walk.status)" size="small">
              {{ statusLabel(item.walk.status) }}
            </el-tag>
          </td>
          <td>
            <el-button data-test="admin-walks-detail" size="small" @click="openDetail(item.walk)">
              {{ t('admin.detail') }}
            </el-button>
          </td>
        </tr>
      </tbody>
    </table>

    <el-empty v-else data-test="admin-walks-empty" :description="t('admin.noResult')" />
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

.admin-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  &__select {
    width: 130px;
  }
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--el-bg-color);

  th,
  td {
    padding: 10px 12px;
    text-align: left;
    border-bottom: 1px solid var(--el-border-color-lighter);
    white-space: nowrap;
  }

  th {
    font-weight: 600;
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
}
</style>
