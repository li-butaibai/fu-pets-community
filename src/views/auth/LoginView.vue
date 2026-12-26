<script setup lang="ts">
import { AxiosError } from 'axios'
import { useRoute, useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useI18n } from 'vue-i18n'
import { loginSchema } from '@/utils/validate'
import { useAuthStore } from '@/stores/auth'
import { feedback } from '@/utils/feedback'
import type { LoginFormValues } from '@/utils/validate'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const { errors, defineField, handleSubmit, isSubmitting } = useForm<LoginFormValues>({
  validationSchema: toTypedSchema(loginSchema),
  initialValues: { username: 'admin', password: '123456' },
})

const [username, usernameAttrs] = defineField('username')
const [password, passwordAttrs] = defineField('password')

const onSubmit = handleSubmit(async (formValues) => {
  try {
    await authStore.login(formValues)
    feedback.success(t('auth.loginSuccess'))
    const redirect = (route.query.redirect as string | undefined) ?? '/'
    await router.push(redirect)
  } catch (error) {
    const data = error instanceof AxiosError ? error.response?.data : undefined
    const message = (data as { message?: string } | undefined)?.message ?? t('auth.loginFailed')
    feedback.error(message)
  }
})

function demoLogin(): void {
  username.value = 'admin'
  password.value = '123456'
  void onSubmit()
}
</script>

<template>
  <div class="login">
    <el-card class="login__card" shadow="always">
      <div class="login__header">
        <h1 class="login__title">{{ t('auth.loginTitle') }}</h1>
        <p class="login__subtitle">{{ t('auth.loginSubtitle') }}</p>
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
        <el-button
          type="primary"
          native-type="submit"
          :loading="isSubmitting"
          class="login__submit"
        >
          {{ t('auth.login') }}
        </el-button>
        <el-button class="login__demo" @click="demoLogin">{{ t('auth.demoLogin') }}</el-button>
        <p class="login__hint">{{ t('auth.loginHint') }}</p>
        <p class="login__register">
          <el-button link type="primary" @click="router.push('/register')">
            {{ t('auth.goRegister') }}
          </el-button>
        </p>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.login {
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

  &__demo {
    width: 100%;
    margin: 8px 0 0;
  }

  &__hint {
    margin: 16px 0 0;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    text-align: center;
  }

  &__register {
    margin: 8px 0 0;
    text-align: center;
  }
}
</style>
