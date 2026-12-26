<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useI18n } from 'vue-i18n'
import BaseTable from '@/components/common/BaseTable.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { itemApi } from '@/api/item'
import { useTable } from '@/composables/useTable'
import { itemSchema } from '@/utils/validate'
import { formatDate, formatMoney } from '@/utils/format'
import { feedback } from '@/utils/feedback'
import { ITEM_CATEGORIES } from '@/constants'
import type { ItemListParams, ItemPayload, ItemVO } from '@/api/types/item'
import type { ItemFormValues } from '@/utils/validate'

defineOptions({ name: 'ItemsView' })

const { t } = useI18n()

const DEFAULT_CATEGORY = ITEM_CATEGORIES[0]

const { loading, list, total, query, search, reset, onPageChange } = useTable<
  ItemVO,
  ItemListParams
>(itemApi.list, { page: 1, pageSize: 10, keyword: '' })

const dialogVisible = ref(false)
const editingId = ref<string | null>(null)

const { errors, defineField, handleSubmit, resetForm } = useForm<ItemFormValues>({
  validationSchema: toTypedSchema(itemSchema),
  initialValues: { name: '', category: DEFAULT_CATEGORY, price: 0, status: 'active' },
})

const [name, nameAttrs] = defineField('name')
const [category, categoryAttrs] = defineField('category')
const [price, priceAttrs] = defineField('price')
const [status, statusAttrs] = defineField('status')

onMounted(() => {
  void search()
})

function openCreate(): void {
  editingId.value = null
  resetForm({ values: { name: '', category: DEFAULT_CATEGORY, price: 0, status: 'active' } })
  dialogVisible.value = true
}

function openEdit(item: ItemVO): void {
  editingId.value = item.id
  resetForm({
    values: { name: item.name, category: item.category, price: item.price, status: item.status },
  })
  dialogVisible.value = true
}

const onSubmit = handleSubmit(async (formValues) => {
  const payload: ItemPayload = { ...formValues }
  if (editingId.value) {
    await itemApi.update(editingId.value, payload)
  } else {
    await itemApi.create(payload)
  }
  feedback.success(t('items.saveSuccess'))
  dialogVisible.value = false
  void search()
})

async function handleDelete(item: ItemVO): Promise<void> {
  const ok = await feedback.confirm(t('items.deleteConfirm'))
  if (!ok) return
  await itemApi.remove(item.id)
  feedback.success(t('items.deleteSuccess'))
  void search()
}

function toItem(value: unknown): ItemVO {
  return value as ItemVO
}

function statusLabel(statusValue: string): string {
  return statusValue === 'active' ? t('common.active') : t('common.inactive')
}
</script>

<template>
  <BaseTable
    :page="query.page"
    :page-size="query.pageSize"
    :loading="loading"
    :total="total"
    @page-change="onPageChange"
  >
    <template #search>
      <el-form inline>
        <el-form-item>
          <el-input
            v-model="query.keyword"
            :placeholder="t('items.searchPlaceholder')"
            clearable
            @keyup.enter="search"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">{{ t('common.search') }}</el-button>
          <el-button @click="reset">{{ t('common.reset') }}</el-button>
        </el-form-item>
      </el-form>
    </template>

    <template #toolbar>
      <el-button type="primary" @click="openCreate">
        <AppIcon name="mdi:plus" />
        {{ t('items.create') }}
      </el-button>
    </template>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="name" :label="t('common.name')" min-width="160" />
      <el-table-column prop="category" :label="t('common.category')" width="120" />
      <el-table-column :label="t('common.price')" width="140">
        <template #default="{ row }">{{ formatMoney(row.price) }}</template>
      </el-table-column>
      <el-table-column :label="t('common.status')" width="120">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'info'">
            {{ statusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="t('common.createdAt')" width="200">
        <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column :label="t('common.actions')" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(toItem(row))">{{
            t('common.edit')
          }}</el-button>
          <el-button link type="danger" @click="handleDelete(toItem(row))">{{
            t('common.delete')
          }}</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? t('items.edit') : t('items.create')"
      width="480px"
    >
      <el-form label-width="80px" @submit.prevent="onSubmit">
        <el-form-item :label="t('common.name')" :error="errors.name">
          <el-input v-model="name" v-bind="nameAttrs" />
        </el-form-item>
        <el-form-item :label="t('common.category')" :error="errors.category">
          <el-select v-model="category" v-bind="categoryAttrs" class="items__select">
            <el-option v-for="c in ITEM_CATEGORIES" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('common.price')" :error="errors.price">
          <el-input-number
            v-model="price"
            v-bind="priceAttrs"
            :min="0"
            :precision="2"
            class="items__select"
          />
        </el-form-item>
        <el-form-item :label="t('common.status')" :error="errors.status">
          <el-radio-group v-model="status" v-bind="statusAttrs">
            <el-radio value="active">{{ t('common.active') }}</el-radio>
            <el-radio value="inactive">{{ t('common.inactive') }}</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onSubmit">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>
  </BaseTable>
</template>

<style scoped lang="scss">
.items {
  &__select {
    width: 100%;
  }
}
</style>
