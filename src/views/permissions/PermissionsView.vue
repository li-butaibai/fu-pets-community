<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useI18n } from 'vue-i18n'
import BaseTable from '@/components/common/BaseTable.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { permissionApi } from '@/api/permission'
import { permissionCreateSchema, permissionUpdateSchema } from '@/utils/validate'
import { feedback } from '@/utils/feedback'
import type {
  CreatePermissionPayload,
  PermissionVO,
  UpdatePermissionPayload,
} from '@/api/types/permission'
import type { PermissionCreateFormValues, PermissionUpdateFormValues } from '@/utils/validate'

defineOptions({ name: 'PermissionsView' })

const { t } = useI18n()

const loading = ref(false)
const list = ref<PermissionVO[]>([])

const createDialogVisible = ref(false)
const editDialogVisible = ref(false)
const editingId = ref<number | null>(null)
const editingCode = ref('')

const pageSize = computed(() => Math.max(list.value.length, 1))

const createForm = useForm<PermissionCreateFormValues>({
  validationSchema: toTypedSchema(permissionCreateSchema),
  initialValues: { code: '', name: '' },
})
const {
  errors: createErrors,
  defineField: createDefineField,
  handleSubmit: createHandleSubmit,
  resetForm: createResetForm,
} = createForm
const [code, codeAttrs] = createDefineField('code')
const [createName, createNameAttrs] = createDefineField('name')

const editForm = useForm<PermissionUpdateFormValues>({
  validationSchema: toTypedSchema(permissionUpdateSchema),
  initialValues: { name: '' },
})
const {
  errors: editErrors,
  defineField: editDefineField,
  handleSubmit: editHandleSubmit,
  resetForm: editResetForm,
} = editForm
const [editName, editNameAttrs] = editDefineField('name')

onMounted(() => {
  void load()
})

async function load(): Promise<void> {
  loading.value = true
  try {
    list.value = await permissionApi.list()
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  createResetForm({ values: { code: '', name: '' } })
  createDialogVisible.value = true
}

function openEdit(row: PermissionVO): void {
  editingId.value = row.id
  editingCode.value = row.code
  editResetForm({ values: { name: row.name } })
  editDialogVisible.value = true
}

const onCreateSubmit = createHandleSubmit(async (values) => {
  try {
    const payload: CreatePermissionPayload = { ...values }
    await permissionApi.create(payload)
    feedback.success(t('permissions.createSuccess'))
    createDialogVisible.value = false
    void load()
  } catch {
    // global feedback already surfaced the backend message
  }
})

const onEditSubmit = editHandleSubmit(async (values) => {
  if (editingId.value == null) return
  try {
    const payload: UpdatePermissionPayload = { ...values }
    await permissionApi.update(editingId.value, payload)
    feedback.success(t('permissions.saveSuccess'))
    editDialogVisible.value = false
    void load()
  } catch {
    // global feedback already surfaced the backend message
  }
})

async function handleDelete(row: PermissionVO): Promise<void> {
  const ok = await feedback.confirm(t('permissions.deleteConfirm'))
  if (!ok) return
  try {
    await permissionApi.remove(row.id)
    feedback.success(t('permissions.deleteSuccess'))
    void load()
  } catch {
    // global feedback already surfaced the backend message
  }
}

function toPermission(value: unknown): PermissionVO {
  return value as PermissionVO
}
</script>

<template>
  <BaseTable :page="1" :page-size="pageSize" :loading="loading" :total="list.length">
    <template #toolbar>
      <el-button type="primary" @click="openCreate">
        <AppIcon name="mdi:plus" />
        {{ t('permissions.create') }}
      </el-button>
    </template>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="code" :label="t('permissions.code')" min-width="180" />
      <el-table-column prop="name" :label="t('permissions.name')" min-width="180" />
      <el-table-column :label="t('common.actions')" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(toPermission(row))">{{
            t('common.edit')
          }}</el-button>
          <el-button link type="danger" @click="handleDelete(toPermission(row))">{{
            t('common.delete')
          }}</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="createDialogVisible" :title="t('permissions.create')" width="480px">
      <el-form label-width="90px" @submit.prevent="onCreateSubmit">
        <el-form-item :label="t('permissions.code')" :error="createErrors.code">
          <el-input v-model="code" v-bind="codeAttrs" placeholder="例如 pet:read" />
        </el-form-item>
        <el-form-item :label="t('permissions.name')" :error="createErrors.name">
          <el-input v-model="createName" v-bind="createNameAttrs" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onCreateSubmit">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialogVisible" :title="t('permissions.edit')" width="480px">
      <el-form label-width="90px" @submit.prevent="onEditSubmit">
        <el-form-item :label="t('permissions.code')">
          <el-input :model-value="editingCode" disabled />
          <div class="permissions__hint">{{ t('permissions.codeImmutable') }}</div>
        </el-form-item>
        <el-form-item :label="t('permissions.name')" :error="editErrors.name">
          <el-input v-model="editName" v-bind="editNameAttrs" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onEditSubmit">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>
  </BaseTable>
</template>

<style scoped lang="scss">
.permissions {
  &__hint {
    font-size: 12px;
    line-height: 1.4;
    color: var(--el-text-color-secondary);
  }
}
</style>
