<script setup lang="ts">
import { AxiosError } from 'axios'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { UploadRequestOptions } from 'element-plus'
import { registerSchema } from '@/utils/validate'
import { authApi } from '@/api/auth'
import { fileApi } from '@/api/file'
import { regionApi } from '@/api/region'
import { feedback } from '@/utils/feedback'
import { DEFAULT_AVATAR_URL } from '@/constants'
import type { RegisterFormValues } from '@/utils/validate'
import type { RegionVO } from '@/api/types/region'

const router = useRouter()
const { t } = useI18n()

const provinces = ref<RegionVO[]>([])
const cities = ref<RegionVO[]>([])
const districts = ref<RegionVO[]>([])

const { errors, defineField, handleSubmit, isSubmitting } = useForm<RegisterFormValues>({
  validationSchema: toTypedSchema(registerSchema),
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
  },
})

const [username, usernameAttrs] = defineField('username')
const [password, passwordAttrs] = defineField('password')
const [nickname, nicknameAttrs] = defineField('nickname')
const [avatar] = defineField('avatar')
const [phone, phoneAttrs] = defineField('phone')
const [email, emailAttrs] = defineField('email')
const [provinceCode, provinceAttrs] = defineField('provinceCode')
const [cityCode, cityAttrs] = defineField('cityCode')
const [districtCode, districtAttrs] = defineField('districtCode')

onMounted(async () => {
  try {
    provinces.value = await regionApi.list()
  } catch {
    provinces.value = []
  }
})

async function onProvinceChange(code: string): Promise<void> {
  cityCode.value = ''
  districtCode.value = ''
  cities.value = []
  districts.value = []
  if (!code) return
  try {
    cities.value = await regionApi.list(code)
  } catch {
    cities.value = []
  }
}

async function onCityChange(code: string): Promise<void> {
  districtCode.value = ''
  districts.value = []
  if (!code) return
  try {
    districts.value = await regionApi.list(code)
  } catch {
    districts.value = []
  }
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

async function handleAvatarUpload(options: UploadRequestOptions): Promise<void> {
  try {
    const result = await fileApi.upload(options.file)
    avatar.value = result.url
    feedback.success(t('auth.avatarUploadSuccess'))
  } catch {
    // the http layer already surfaced the backend message
  }
}

function useDefaultAvatar(): void {
  avatar.value = DEFAULT_AVATAR_URL
}

const onSubmit = handleSubmit(async (formValues) => {
  try {
    await authApi.register({
      ...formValues,
      email: formValues.email || undefined,
    })
    feedback.success(t('auth.registerSuccess'))
    await router.push('/login')
  } catch (error) {
    const data = error instanceof AxiosError ? error.response?.data : undefined
    const message = (data as { message?: string } | undefined)?.message ?? t('auth.registerFailed')
    feedback.error(message)
  }
})
</script>

<template>
  <div class="register">
    <el-card class="register__card" shadow="always">
      <div class="register__header">
        <h1 class="register__title">{{ t('auth.registerTitle') }}</h1>
        <p class="register__subtitle">{{ t('auth.registerSubtitle') }}</p>
      </div>
      <el-form label-position="top" @submit.prevent="onSubmit">
        <el-form-item :label="t('auth.username')" :error="errors.username">
          <el-input v-model="username" v-bind="usernameAttrs" :placeholder="t('auth.username')" />
        </el-form-item>
        <el-form-item :label="t('auth.password')" :error="errors.password">
          <el-input
            v-model="password"
            v-bind="passwordAttrs"
            type="password"
            show-password
            :placeholder="t('auth.password')"
          />
        </el-form-item>
        <el-form-item :label="t('auth.nickname')" :error="errors.nickname">
          <el-input v-model="nickname" v-bind="nicknameAttrs" :placeholder="t('auth.nickname')" />
        </el-form-item>
        <el-form-item :label="t('auth.avatar')" :error="errors.avatar">
          <div class="register__avatar-row">
            <el-upload
              :show-file-list="false"
              :http-request="handleAvatarUpload"
              :before-upload="beforeAvatarUpload"
              accept=".jpg,.jpeg,.png,.webp"
            >
              <img v-if="avatar" :src="avatar" class="register__avatar-preview" alt="avatar" />
              <div v-else class="register__avatar-placeholder">+</div>
            </el-upload>
            <el-button link type="primary" @click="useDefaultAvatar">
              {{ t('auth.useDefaultAvatar') }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item :label="t('auth.phone')" :error="errors.phone">
          <el-input v-model="phone" v-bind="phoneAttrs" :placeholder="t('auth.phone')" />
        </el-form-item>
        <el-form-item :label="t('auth.email')" :error="errors.email">
          <el-input v-model="email" v-bind="emailAttrs" :placeholder="t('auth.emailOptional')" />
        </el-form-item>
        <el-form-item :label="t('auth.province')" :error="errors.provinceCode">
          <el-select
            v-model="provinceCode"
            v-bind="provinceAttrs"
            :placeholder="t('auth.province')"
            @change="onProvinceChange"
          >
            <el-option
              v-for="item in provinces"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('auth.city')" :error="errors.cityCode">
          <el-select
            v-model="cityCode"
            v-bind="cityAttrs"
            :placeholder="t('auth.city')"
            :disabled="!provinceCode"
            @change="onCityChange"
          >
            <el-option
              v-for="item in cities"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('auth.district')" :error="errors.districtCode">
          <el-select
            v-model="districtCode"
            v-bind="districtAttrs"
            :placeholder="t('auth.district')"
            :disabled="!cityCode"
          >
            <el-option
              v-for="item in districts"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-button
          type="primary"
          native-type="submit"
          :loading="isSubmitting"
          class="register__submit"
        >
          {{ t('auth.register') }}
        </el-button>
        <el-button class="register__back" @click="router.push('/login')">
          {{ t('auth.goLogin') }}
        </el-button>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.register {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 16px;
  background-color: var(--el-bg-color-page);

  &__card {
    width: 100%;
    max-width: 400px;
  }

  &__header {
    margin-bottom: 24px;
    text-align: center;
  }

  &__title {
    margin: 0 0 8px;
    font-size: 24px;
  }

  &__subtitle {
    margin: 0;
    color: var(--el-text-color-secondary);
    font-size: 14px;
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

  &__submit {
    width: 100%;
  }

  &__back {
    width: 100%;
    margin: 8px 0 0;
  }

  :deep(.el-select) {
    width: 100%;
  }
}
</style>
