<script setup lang="ts">
import { AxiosError } from 'axios'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { registerSchema } from '@/utils/validate'
import { authApi } from '@/api/auth'
import { regionApi } from '@/api/region'
import { feedback } from '@/utils/feedback'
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
    provinceCode: '',
    cityCode: '',
    districtCode: '',
  },
})

const [username, usernameAttrs] = defineField('username')
const [password, passwordAttrs] = defineField('password')
const [nickname, nicknameAttrs] = defineField('nickname')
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

const onSubmit = handleSubmit(async (formValues) => {
  try {
    await authApi.register(formValues)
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
