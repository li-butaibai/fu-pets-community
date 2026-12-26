<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useI18n } from 'vue-i18n'
import BaseTable from '@/components/common/BaseTable.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { userApi } from '@/api/user'
import { fileApi } from '@/api/file'
import { roleApi } from '@/api/role'
import { regionApi } from '@/api/region'
import { useTable } from '@/composables/useTable'
import { resetPasswordSchema, userCreateSchema, userUpdateSchema } from '@/utils/validate'
import { feedback } from '@/utils/feedback'
import { DEFAULT_AVATAR_URL } from '@/constants'
import type { UploadRequestOptions } from 'element-plus'
import type { RegionVO } from '@/api/types/region'
import type { RoleVO } from '@/api/types/role'
import type {
  CreateUserPayload,
  UpdateUserPayload,
  UserListParams,
  UserStatus,
  UserVO,
} from '@/api/types/user'
import type {
  ResetPasswordFormValues,
  UserCreateFormValues,
  UserUpdateFormValues,
} from '@/utils/validate'

defineOptions({ name: 'UsersView' })

const { t } = useI18n()

const { loading, list, total, query, search, reset, onPageChange } = useTable<
  UserVO,
  UserListParams
>(userApi.list, { page: 1, pageSize: 10, keyword: '' })

const roleOptions = ref<RoleVO[]>([])
const provinces = ref<RegionVO[]>([])
const createCities = ref<RegionVO[]>([])
const createDistricts = ref<RegionVO[]>([])
const editCities = ref<RegionVO[]>([])
const editDistricts = ref<RegionVO[]>([])

const createDialogVisible = ref(false)
const editDialogVisible = ref(false)
const resetDialogVisible = ref(false)
const editingId = ref<number | null>(null)
const editingUsername = ref('')
const resettingId = ref<number | null>(null)

const createForm = useForm<UserCreateFormValues>({
  validationSchema: toTypedSchema(userCreateSchema),
  initialValues: {
    username: '',
    password: '',
    nickname: '',
    avatar: '',
    phone: '',
    email: '',
    provinceCode: '',
    cityCode: '',
    districtCode: '',
    roleIds: [],
  },
})
const {
  errors: createErrors,
  defineField: createDefineField,
  handleSubmit: createHandleSubmit,
  resetForm: createResetForm,
} = createForm
const [cUsername, cUsernameAttrs] = createDefineField('username')
const [cPassword, cPasswordAttrs] = createDefineField('password')
const [cNickname, cNicknameAttrs] = createDefineField('nickname')
const [cAvatar] = createDefineField('avatar')
const [cPhone, cPhoneAttrs] = createDefineField('phone')
const [cEmail, cEmailAttrs] = createDefineField('email')
const [cProvinceCode, cProvinceCodeAttrs] = createDefineField('provinceCode')
const [cCityCode, cCityCodeAttrs] = createDefineField('cityCode')
const [cDistrictCode, cDistrictCodeAttrs] = createDefineField('districtCode')
const [cRoleIds, cRoleIdsAttrs] = createDefineField('roleIds')

const editForm = useForm<UserUpdateFormValues>({
  validationSchema: toTypedSchema(userUpdateSchema),
  initialValues: {
    nickname: '',
    avatar: '',
    phone: '',
    email: '',
    provinceCode: '',
    cityCode: '',
    districtCode: '',
    roleIds: [],
  },
})
const {
  errors: editErrors,
  defineField: editDefineField,
  handleSubmit: editHandleSubmit,
  resetForm: editResetForm,
} = editForm
const [eNickname, eNicknameAttrs] = editDefineField('nickname')
const [eAvatar] = editDefineField('avatar')
const [ePhone, ePhoneAttrs] = editDefineField('phone')
const [eEmail, eEmailAttrs] = editDefineField('email')
const [eProvinceCode, eProvinceCodeAttrs] = editDefineField('provinceCode')
const [eCityCode, eCityCodeAttrs] = editDefineField('cityCode')
const [eDistrictCode, eDistrictCodeAttrs] = editDefineField('districtCode')
const [eRoleIds, eRoleIdsAttrs] = editDefineField('roleIds')

const resetForm = useForm<ResetPasswordFormValues>({
  validationSchema: toTypedSchema(resetPasswordSchema),
  initialValues: { newPassword: '' },
})
const {
  errors: resetErrors,
  defineField: resetDefineField,
  handleSubmit: resetHandleSubmit,
  resetForm: resetPwdResetForm,
} = resetForm
const [newPassword, newPasswordAttrs] = resetDefineField('newPassword')

onMounted(() => {
  void search()
  void loadProvinces()
  void loadRoles()
})

async function loadProvinces(): Promise<void> {
  try {
    provinces.value = await regionApi.list()
  } catch {
    provinces.value = []
  }
}

async function loadRoles(): Promise<void> {
  try {
    roleOptions.value = await roleApi.list()
  } catch {
    roleOptions.value = []
  }
}

async function fetchChildren(parentCode: string): Promise<RegionVO[]> {
  if (!parentCode) return []
  try {
    return await regionApi.list(parentCode)
  } catch {
    return []
  }
}

function openCreate(): void {
  createResetForm({
    values: {
      username: '',
      password: '',
      nickname: '',
      avatar: '',
      phone: '',
      email: '',
      provinceCode: '',
      cityCode: '',
      districtCode: '',
      roleIds: [],
    },
  })
  createCities.value = []
  createDistricts.value = []
  createDialogVisible.value = true
}

async function openEdit(row: UserVO): Promise<void> {
  editingId.value = row.id
  editingUsername.value = row.username
  editResetForm({
    values: {
      nickname: row.nickname,
      avatar: row.avatar ?? '',
      phone: row.phone ?? '',
      email: row.email ?? '',
      provinceCode: row.provinceCode,
      cityCode: row.cityCode,
      districtCode: row.districtCode,
      roleIds: row.roles.map((role) => role.id),
    },
  })
  editCities.value = await fetchChildren(row.provinceCode)
  editDistricts.value = await fetchChildren(row.cityCode)
  editDialogVisible.value = true
}

function openReset(row: UserVO): void {
  resettingId.value = row.id
  resetPwdResetForm({ values: { newPassword: '' } })
  resetDialogVisible.value = true
}

function onCreateProvinceChange(code: string): void {
  cCityCode.value = ''
  cDistrictCode.value = ''
  createDistricts.value = []
  void fetchChildren(code).then((items) => (createCities.value = items))
}

function onCreateCityChange(code: string): void {
  cDistrictCode.value = ''
  void fetchChildren(code).then((items) => (createDistricts.value = items))
}

function onEditProvinceChange(code: string): void {
  eCityCode.value = ''
  eDistrictCode.value = ''
  editDistricts.value = []
  void fetchChildren(code).then((items) => (editCities.value = items))
}

function onEditCityChange(code: string): void {
  eDistrictCode.value = ''
  void fetchChildren(code).then((items) => (editDistricts.value = items))
}

function beforeAvatarUpload(raw: File): boolean {
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(raw.type)) {
    feedback.error(t('auth.avatarTypeError'))
    return false
  }
  if (raw.size > 2 * 1024 * 1024) {
    feedback.error(t('auth.avatarSizeError'))
    return false
  }
  return true
}

async function handleCreateAvatarUpload(options: UploadRequestOptions): Promise<void> {
  try {
    const result = await fileApi.upload(options.file)
    cAvatar.value = result.url
    feedback.success(t('auth.avatarUploadSuccess'))
  } catch {
    // surfaced by the http layer
  }
}

async function handleEditAvatarUpload(options: UploadRequestOptions): Promise<void> {
  try {
    const result = await fileApi.upload(options.file)
    eAvatar.value = result.url
    feedback.success(t('auth.avatarUploadSuccess'))
  } catch {
    // surfaced by the http layer
  }
}

function useDefaultCreateAvatar(): void {
  cAvatar.value = DEFAULT_AVATAR_URL
}

function useDefaultEditAvatar(): void {
  eAvatar.value = DEFAULT_AVATAR_URL
}

const onCreateSubmit = createHandleSubmit(async (values) => {
  try {
    const payload: CreateUserPayload = { ...values }
    await userApi.create(payload)
    feedback.success(t('users.createSuccess'))
    createDialogVisible.value = false
    void search()
  } catch {
    // global feedback already surfaced the backend message
  }
})

const onEditSubmit = editHandleSubmit(async (values) => {
  if (editingId.value == null) return
  try {
    const payload: UpdateUserPayload = { ...values }
    await userApi.update(editingId.value, payload)
    feedback.success(t('users.saveSuccess'))
    editDialogVisible.value = false
    void search()
  } catch {
    // global feedback already surfaced the backend message
  }
})

const onResetSubmit = resetHandleSubmit(async (values) => {
  if (resettingId.value == null) return
  try {
    await userApi.resetPassword(resettingId.value, { newPassword: values.newPassword })
    feedback.success(t('users.resetSuccess'))
    resetDialogVisible.value = false
  } catch {
    // global feedback already surfaced the backend message
  }
})

async function handleDisable(row: UserVO): Promise<void> {
  const ok = await feedback.confirm(t('users.disableConfirm'))
  if (!ok) return
  try {
    await userApi.disable(row.id)
    feedback.success(t('users.disableSuccess'))
    void search()
  } catch {
    // already surfaced
  }
}

async function handleEnable(row: UserVO): Promise<void> {
  try {
    await userApi.enable(row.id)
    feedback.success(t('users.enableSuccess'))
    void search()
  } catch {
    // already surfaced
  }
}

async function handleDelete(row: UserVO): Promise<void> {
  const ok = await feedback.confirm(t('users.deleteConfirm'))
  if (!ok) return
  try {
    await userApi.remove(row.id)
    feedback.success(t('users.deleteSuccess'))
    void search()
  } catch {
    // already surfaced
  }
}

function isAdmin(row: UserVO): boolean {
  return row.username === 'admin'
}

function statusType(status: UserStatus): 'success' | 'warning' | 'info' {
  if (status === 'ENABLED') return 'success'
  if (status === 'DISABLED') return 'warning'
  return 'info'
}

function statusLabel(status: UserStatus): string {
  if (status === 'ENABLED') return t('users.enabled')
  if (status === 'DISABLED') return t('users.disabled')
  return t('users.softDeleted')
}

function regionLabel(row: UserVO): string {
  return [row.provinceName, row.cityName, row.districtName].filter(Boolean).join(' ')
}

function toUser(value: unknown): UserVO {
  return value as UserVO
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
            :placeholder="t('users.searchPlaceholder')"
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
        {{ t('users.create') }}
      </el-button>
    </template>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="username" :label="t('auth.username')" min-width="140" />
      <el-table-column prop="nickname" :label="t('auth.nickname')" min-width="120" />
      <el-table-column :label="t('users.region')" min-width="180">
        <template #default="{ row }">{{ regionLabel(toUser(row)) }}</template>
      </el-table-column>
      <el-table-column :label="t('users.roles')" min-width="140">
        <template #default="{ row }">
          <el-tag
            v-for="role in toUser(row).roles"
            :key="role.id"
            size="small"
            class="users__role-tag"
          >
            {{ role.name }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="t('common.status')" width="100">
        <template #default="{ row }">
          <el-tag :type="statusType(toUser(row).status)">{{
            statusLabel(toUser(row).status)
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="t('common.actions')" width="260" fixed="right">
        <template #default="{ row }">
          <template v-if="toUser(row).status !== 'SOFT_DELETED'">
            <el-button link type="primary" @click="openEdit(toUser(row))">{{
              t('common.edit')
            }}</el-button>
            <el-button
              v-if="toUser(row).status === 'DISABLED'"
              link
              type="success"
              @click="handleEnable(toUser(row))"
            >
              {{ t('users.enable') }}
            </el-button>
            <el-button
              v-if="toUser(row).status === 'ENABLED' && !isAdmin(toUser(row))"
              link
              type="warning"
              @click="handleDisable(toUser(row))"
            >
              {{ t('users.disable') }}
            </el-button>
            <el-button link type="primary" @click="openReset(toUser(row))">{{
              t('users.resetPassword')
            }}</el-button>
            <el-button
              v-if="!isAdmin(toUser(row))"
              link
              type="danger"
              @click="handleDelete(toUser(row))"
            >
              {{ t('common.delete') }}
            </el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="createDialogVisible" :title="t('users.create')" width="560px">
      <el-form label-width="80px" @submit.prevent="onCreateSubmit">
        <el-form-item :label="t('auth.username')" :error="createErrors.username">
          <el-input v-model="cUsername" v-bind="cUsernameAttrs" />
        </el-form-item>
        <el-form-item :label="t('auth.password')" :error="createErrors.password">
          <el-input v-model="cPassword" v-bind="cPasswordAttrs" type="password" show-password />
        </el-form-item>
        <el-form-item :label="t('auth.nickname')" :error="createErrors.nickname">
          <el-input v-model="cNickname" v-bind="cNicknameAttrs" />
        </el-form-item>
        <el-form-item :label="t('users.avatar')" :error="createErrors.avatar">
          <div class="users__avatar-row">
            <el-upload
              :show-file-list="false"
              :http-request="handleCreateAvatarUpload"
              :before-upload="beforeAvatarUpload"
              accept=".jpg,.jpeg,.png,.webp"
            >
              <img v-if="cAvatar" :src="cAvatar" class="users__avatar-preview" alt="avatar" />
              <div v-else class="users__avatar-placeholder">+</div>
            </el-upload>
            <el-button link type="primary" @click="useDefaultCreateAvatar">
              {{ t('auth.useDefaultAvatar') }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item :label="t('users.phone')" :error="createErrors.phone">
          <el-input v-model="cPhone" v-bind="cPhoneAttrs" />
        </el-form-item>
        <el-form-item :label="t('users.email')" :error="createErrors.email">
          <el-input v-model="cEmail" v-bind="cEmailAttrs" />
        </el-form-item>
        <el-form-item :label="t('auth.province')" :error="createErrors.provinceCode">
          <el-select
            v-model="cProvinceCode"
            v-bind="cProvinceCodeAttrs"
            :placeholder="t('auth.province')"
            @change="onCreateProvinceChange"
          >
            <el-option
              v-for="item in provinces"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('auth.city')" :error="createErrors.cityCode">
          <el-select
            v-model="cCityCode"
            v-bind="cCityCodeAttrs"
            :placeholder="t('auth.city')"
            :disabled="!cProvinceCode"
            @change="onCreateCityChange"
          >
            <el-option
              v-for="item in createCities"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('auth.district')" :error="createErrors.districtCode">
          <el-select
            v-model="cDistrictCode"
            v-bind="cDistrictCodeAttrs"
            :placeholder="t('auth.district')"
            :disabled="!cCityCode"
          >
            <el-option
              v-for="item in createDistricts"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('users.roles')" :error="createErrors.roleIds">
          <el-select
            v-model="cRoleIds"
            v-bind="cRoleIdsAttrs"
            multiple
            :placeholder="t('users.roles')"
          >
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onCreateSubmit">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialogVisible" :title="t('users.edit')" width="560px">
      <el-form label-width="80px" @submit.prevent="onEditSubmit">
        <el-form-item :label="t('auth.username')">
          <el-input :model-value="editingUsername" disabled />
        </el-form-item>
        <el-form-item :label="t('auth.nickname')" :error="editErrors.nickname">
          <el-input v-model="eNickname" v-bind="eNicknameAttrs" />
        </el-form-item>
        <el-form-item :label="t('users.avatar')" :error="editErrors.avatar">
          <div class="users__avatar-row">
            <el-upload
              :show-file-list="false"
              :http-request="handleEditAvatarUpload"
              :before-upload="beforeAvatarUpload"
              accept=".jpg,.jpeg,.png,.webp"
            >
              <img v-if="eAvatar" :src="eAvatar" class="users__avatar-preview" alt="avatar" />
              <div v-else class="users__avatar-placeholder">+</div>
            </el-upload>
            <el-button link type="primary" @click="useDefaultEditAvatar">
              {{ t('auth.useDefaultAvatar') }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item :label="t('users.phone')" :error="editErrors.phone">
          <el-input v-model="ePhone" v-bind="ePhoneAttrs" />
        </el-form-item>
        <el-form-item :label="t('users.email')" :error="editErrors.email">
          <el-input v-model="eEmail" v-bind="eEmailAttrs" />
        </el-form-item>
        <el-form-item :label="t('auth.province')" :error="editErrors.provinceCode">
          <el-select
            v-model="eProvinceCode"
            v-bind="eProvinceCodeAttrs"
            :placeholder="t('auth.province')"
            @change="onEditProvinceChange"
          >
            <el-option
              v-for="item in provinces"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('auth.city')" :error="editErrors.cityCode">
          <el-select
            v-model="eCityCode"
            v-bind="eCityCodeAttrs"
            :placeholder="t('auth.city')"
            :disabled="!eProvinceCode"
            @change="onEditCityChange"
          >
            <el-option
              v-for="item in editCities"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('auth.district')" :error="editErrors.districtCode">
          <el-select
            v-model="eDistrictCode"
            v-bind="eDistrictCodeAttrs"
            :placeholder="t('auth.district')"
            :disabled="!eCityCode"
          >
            <el-option
              v-for="item in editDistricts"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('users.roles')" :error="editErrors.roleIds">
          <el-select
            v-model="eRoleIds"
            v-bind="eRoleIdsAttrs"
            multiple
            :placeholder="t('users.roles')"
          >
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onEditSubmit">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="resetDialogVisible" :title="t('users.resetPassword')" width="440px">
      <el-form label-width="80px" @submit.prevent="onResetSubmit">
        <el-form-item :label="t('users.newPassword')" :error="resetErrors.newPassword">
          <el-input v-model="newPassword" v-bind="newPasswordAttrs" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetDialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="onResetSubmit">{{ t('common.confirm') }}</el-button>
      </template>
    </el-dialog>
  </BaseTable>
</template>

<style scoped lang="scss">
.users {
  &__role-tag {
    margin-right: 4px;
  }

  &__avatar-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  &__avatar-preview {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid var(--el-border-color);
  }

  &__avatar-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border: 1px dashed var(--el-border-color);
    border-radius: 50%;
    color: var(--el-text-color-secondary);
    font-size: 24px;
  }
}

:deep(.el-select) {
  width: 100%;
}
</style>
