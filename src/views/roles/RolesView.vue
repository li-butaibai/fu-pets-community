<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useI18n } from 'vue-i18n'
import BaseTable from '@/components/common/BaseTable.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { roleApi } from '@/api/role'
import { permissionApi } from '@/api/permission'
import { roleCreateSchema, roleUpdateSchema } from '@/utils/validate'
import { feedback } from '@/utils/feedback'
import type { PermissionVO } from '@/api/types/permission'
import type { CreateRolePayload, RoleVO, UpdateRolePayload } from '@/api/types/role'
import type { RoleCreateFormValues, RoleUpdateFormValues } from '@/utils/validate'

defineOptions({ name: 'RolesView' })

const { t } = useI18n()

const loading = ref(false)
const list = ref<RoleVO[]>([])
const permissionOptions = ref<PermissionVO[]>([])

const createDialogVisible = ref(false)
const editDialogVisible = ref(false)
const editingId = ref<number | null>(null)
const editingCode = ref('')
const editingSystem = ref(false)

const pageSize = computed(() => Math.max(list.value.length, 1))

const permissionMap = computed(() => {
  const map = new Map<number, PermissionVO>()
  for (const permission of permissionOptions.value) map.set(permission.id, permission)
  return map
})

const createForm = useForm<RoleCreateFormValues>({
  validationSchema: toTypedSchema(roleCreateSchema),
  initialValues: { code: '', name: '', permissionIds: [] },
})
const {
  errors: createErrors,
  defineField: createDefineField,
  handleSubmit: createHandleSubmit,
  resetForm: createResetForm,
} = createForm
const [code, codeAttrs] = createDefineField('code')
const [createName, createNameAttrs] = createDefineField('name')
const [createPermissionIds, createPermissionIdsAttrs] = createDefineField('permissionIds')

const editForm = useForm<RoleUpdateFormValues>({
  validationSchema: toTypedSchema(roleUpdateSchema),
  initialValues: { name: '', permissionIds: [] },
})
const {
  errors: editErrors,
  defineField: editDefineField,
  handleSubmit: editHandleSubmit,
  resetForm: editResetForm,
} = editForm
const [editName, editNameAttrs] = editDefineField('name')
const [editPermissionIds, editPermissionIdsAttrs] = editDefineField('permissionIds')

onMounted(() => {
  void load()
  void loadPermissions()
})

async function load(): Promise<void> {
  loading.value = true
  try {
    list.value = await roleApi.list()
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

async function loadPermissions(): Promise<void> {
  try {
    permissionOptions.value = await permissionApi.list()
  } catch {
    permissionOptions.value = []
  }
}

function openCreate(): void {
  createResetForm({ values: { code: '', name: '', permissionIds: [] } })
  createDialogVisible.value = true
}

function openEdit(row: RoleVO): void {
  editingId.value = row.id
  editingCode.value = row.code
  editingSystem.value = row.system
  editResetForm({ values: { name: row.name, permissionIds: [...row.permissionIds] } })
  editDialogVisible.value = true
}

const onCreateSubmit = createHandleSubmit(async (values) => {
  try {
    const payload: CreateRolePayload = { ...values }
    await roleApi.create(payload)
    feedback.success(t('roles.createSuccess'))
    createDialogVisible.value = false
    void load()
  } catch {
    // global feedback already surfaced the backend message
  }
})

const onEditSubmit = editHandleSubmit(async (values) => {
  if (editingId.value == null) return
  try {
    const payload: UpdateRolePayload = { ...values }
    await roleApi.update(editingId.value, payload)
    feedback.success(t('roles.saveSuccess'))
    editDialogVisible.value = false
    void load()
  } catch {
    // global feedback already surfaced the backend message
  }
})

async function handleDelete(row: RoleVO): Promise<void> {
  const ok = await feedback.confirm(t('roles.deleteConfirm'))
  if (!ok) return
  try {
    await roleApi.remove(row.id)
    feedback.success(t('roles.deleteSuccess'))
    void load()
  } catch {
    // global feedback already surfaced the backend message
  }
}

function permissionLabel(id: number): string {
  return permissionMap.value.get(id)?.code ?? String(id)
}

function toRole(value: unknown): RoleVO {
  return value as RoleVO
}
</script>

<template>
  <BaseTable :page="1" :page-size="pageSize" :loading="loading" :total="list.length">
    <template #toolbar>
      <el-button type="primary" @click="openCreate">
        <AppIcon name="mdi:plus" />
        {{ t('roles.create') }}
      </el-button>
    </template>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="code" :label="t('roles.code')" min-width="140" />
      <el-table-column prop="name" :label="t('roles.name')" min-width="140" />
      <el-table-column :label="t('roles.type')" width="110">
        <template #default="{ row }">
          <el-tag :type="toRole(row).system ? 'info' : 'success'">
            {{ toRole(row).system ? t('roles.system') : t('roles.custom') }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="t('roles.permissions')" min-width="220">
        <template #default="{ row }">
          <el-tag
            v-for="id in toRole(row).permissionIds"
            :key="id"
            size="small"
            class="roles__perm-tag"
          >
            {{ permissionLabel(id) }}
          </el-tag>
          <span v-if="toRole(row).permissionIds.length === 0" class="roles__empty">
            {{ t('common.empty') }}
          </span>
        </template>
      </el-table-column>
      <el-table-column :label="t('common.actions')" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(toRole(row))">{{
            t('common.edit')
          }}</el-button>
          <el-button
            v-if="!toRole(row).system"
            link
            type="danger"
            @click="handleDelete(toRole(row))"
          >
            {{ t('common.delete') }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="createDialogVisible" :title="t('roles.create')" width="520px">
      <el-form label-width="90px" @submit.prevent="onCreateSubmit">
        <el-form-item :label="t('roles.code')" :error="createErrors.code">
          <el-input v-model="code" v-bind="codeAttrs" placeholder="例如 operator" />
        </el-form-item>
        <el-form-item :label="t('roles.name')" :error="createErrors.name">
          <el-input v-model="createName" v-bind="createNameAttrs" />
        </el-form-item>
        <el-form-item :label="t('roles.permissions')" :error="createErrors.permissionIds">
          <el-checkbox-group
            v-model="createPermissionIds"
            v-bind="createPermissionIdsAttrs"
            class="roles__checks"
          >
            <el-checkbox v-for="p in permissionOptions" :key="p.id" :value="p.id">
              {{ p.name }}（{{ p.code }}）
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onCreateSubmit">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialogVisible" :title="t('roles.edit')" width="520px">
      <el-form label-width="90px" @submit.prevent="onEditSubmit">
        <el-form-item :label="t('roles.code')">
          <el-input :model-value="editingCode" disabled />
          <div class="roles__hint">{{ t('roles.codeImmutable') }}</div>
        </el-form-item>
        <el-form-item :label="t('roles.name')" :error="editErrors.name">
          <el-input v-model="editName" v-bind="editNameAttrs" :disabled="editingSystem" />
          <div v-if="editingSystem" class="roles__hint">
            {{ t('roles.presetNameImmutable') }}
          </div>
        </el-form-item>
        <el-form-item :label="t('roles.permissions')" :error="editErrors.permissionIds">
          <el-checkbox-group
            v-model="editPermissionIds"
            v-bind="editPermissionIdsAttrs"
            class="roles__checks"
          >
            <el-checkbox v-for="p in permissionOptions" :key="p.id" :value="p.id">
              {{ p.name }}（{{ p.code }}）
            </el-checkbox>
          </el-checkbox-group>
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
.roles {
  &__perm-tag {
    margin-right: 4px;
  }

  &__empty {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  &__hint {
    font-size: 12px;
    line-height: 1.4;
    color: var(--el-text-color-secondary);
  }

  &__checks {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}
</style>
