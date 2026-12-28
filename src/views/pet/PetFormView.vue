<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { UploadRequestOptions } from 'element-plus'
import { petApi } from '@/api/social/pet'
import { breedApi } from '@/api/social/breed'
import { uploadImage } from '@/api/social/common'
import {
  SPECIES_LABEL,
  SPECIES_ORDER,
  GENDER_LABEL,
  AGE_UNIT_LABEL,
  DEFAULT_PET_AVATAR_URL,
} from '@/constants/social'
import { feedback } from '@/utils/feedback'
import {
  validatePetForm,
  toPetPayload,
  pickPreservedFields,
  type PetFormState,
} from '@/utils/petForm'
import type { PetPayload, Species, Gender, AgeUnit, BreedVO } from '@/api/types/social'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const isEdit = computed(() => route.name === 'PetEdit')
const petId = computed(() => Number(route.params.id))

const preserved = ref<Partial<PetPayload>>({})
const loading = ref(false)
const submitting = ref(false)
const errorHint = ref('')

const form = reactive<PetFormState>({
  species: '',
  nickname: '',
  avatarUrl: '',
  breed: '',
  ageValue: null,
  ageUnit: '',
  gender: '',
  intro: '',
})

const ageValueInput = computed({
  get: () => (form.ageValue === null ? '' : String(form.ageValue)),
  set: (value: string) => {
    const parsed = Number(value)
    form.ageValue = value === '' || Number.isNaN(parsed) ? null : parsed
  },
})

const speciesOptions = SPECIES_ORDER.map((value) => ({
  value,
  label: SPECIES_LABEL[value],
}))
const genderOptions = (['MALE', 'FEMALE', 'UNKNOWN'] as Gender[]).map((value) => ({
  value,
  label: GENDER_LABEL[value],
}))
const ageUnitOptions = (['YEAR', 'MONTH'] as AgeUnit[]).map((value) => ({
  value,
  label: AGE_UNIT_LABEL[value],
}))

const breedOptions = ref<BreedVO[]>([])
const breedLoading = ref(false)

async function loadBreeds(species: string): Promise<void> {
  breedOptions.value = []
  if (!species) return
  breedLoading.value = true
  try {
    breedOptions.value = await breedApi.list(species)
  } catch {
    // http 层已提示
  } finally {
    breedLoading.value = false
  }
}

function handleSpeciesChange(value: Species): void {
  form.breed = ''
  void loadBreeds(value)
}

function breedLabel(breed: BreedVO): string {
  return breed.alias ? `${breed.name}（${breed.alias}）` : breed.name
}

onMounted(async () => {
  if (!isEdit.value) return
  loading.value = true
  try {
    const pet = await petApi.get(petId.value)
    form.species = (pet.species as Species) ?? ''
    form.nickname = pet.nickname ?? ''
    form.avatarUrl = pet.avatarUrl ?? ''
    form.breed = pet.breed ?? ''
    form.ageValue = pet.ageValue ?? null
    form.ageUnit = (pet.ageUnit as AgeUnit) ?? ''
    form.gender = (pet.gender as Gender) ?? ''
    form.intro = pet.intro ?? ''
    preserved.value = pickPreservedFields(pet)
    if (form.species) void loadBreeds(form.species)
  } catch {
    feedback.error(t('pet.loadFailed'))
  } finally {
    loading.value = false
  }
})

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
    const result = await uploadImage(options.file)
    form.avatarUrl = result.url
  } catch {
    // http 层已提示
  }
}

function useDefaultAvatar(): void {
  form.avatarUrl = DEFAULT_PET_AVATAR_URL
}

async function onSubmit(): Promise<void> {
  const message = validatePetForm(form)
  if (message) {
    errorHint.value = message
    return
  }
  errorHint.value = ''
  submitting.value = true
  try {
    const payload = { ...preserved.value, ...toPetPayload(form) }
    const saved = isEdit.value
      ? await petApi.update(petId.value, payload)
      : await petApi.create(payload)
    feedback.success(t('pet.saveSuccess'))
    await router.push(`/pets/${saved.id}`)
  } catch {
    // http 层已提示（20001/20002/20004/20005 等）
  } finally {
    submitting.value = false
  }
}

function cancel(): void {
  if (isEdit.value) void router.push(`/pets/${petId.value}`)
  else void router.push('/me')
}
</script>

<template>
  <div class="page" data-test="pet-form">
    <div class="page__title">{{ isEdit ? t('pet.editPet') : t('pet.addPet') }}</div>
    <el-card class="pet-form__card" shadow="never">
      <el-skeleton v-if="loading" :rows="4" animated />
      <el-form v-else label-position="top" @submit.prevent="onSubmit">
        <el-form-item :label="t('pet.species')" required>
          <el-select
            v-model="form.species"
            data-test="pet-species"
            :placeholder="t('pet.pleaseSelect')"
            @change="handleSpeciesChange"
          >
            <el-option
              v-for="option in speciesOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('pet.nickname')" required>
          <el-input v-model="form.nickname" :placeholder="t('pet.nicknamePlaceholder')" />
        </el-form-item>
        <el-form-item :label="t('pet.avatar')" required>
          <div class="pet-form__avatar-row">
            <el-upload
              :show-file-list="false"
              :http-request="handleAvatarUpload"
              :before-upload="beforeAvatarUpload"
              accept=".jpg,.jpeg,.png,.webp"
            >
              <img
                v-if="form.avatarUrl"
                :src="form.avatarUrl"
                class="pet-form__avatar-preview"
                alt="avatar"
              />
              <div v-else class="pet-form__avatar-placeholder">+</div>
            </el-upload>
            <el-button link type="primary" @click="useDefaultAvatar">
              {{ t('pet.useDefaultAvatar') }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item :label="t('pet.breed')">
          <el-select
            v-model="form.breed"
            data-test="pet-breed"
            :placeholder="t('pet.breedPlaceholder')"
            :loading="breedLoading"
            clearable
            filterable
          >
            <el-option
              v-for="breed in breedOptions"
              :key="breed.id"
              :label="breedLabel(breed)"
              :value="breed.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('pet.age')">
          <div class="pet-form__age-row">
            <el-input
              v-model="ageValueInput"
              :placeholder="t('pet.ageValuePlaceholder')"
              class="pet-form__age-value"
            />
            <el-select
              v-model="form.ageUnit"
              data-test="pet-age-unit"
              :placeholder="t('pet.pleaseSelect')"
              class="pet-form__age-unit"
            >
              <el-option
                v-for="option in ageUnitOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
          </div>
        </el-form-item>
        <el-form-item :label="t('pet.gender')">
          <el-select
            v-model="form.gender"
            data-test="pet-gender"
            :placeholder="t('pet.pleaseSelect')"
          >
            <el-option
              v-for="option in genderOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('pet.intro')">
          <el-input
            v-model="form.intro"
            type="textarea"
            :rows="2"
            :maxlength="200"
            show-word-limit
            :placeholder="t('pet.introPlaceholder')"
          />
        </el-form-item>
        <div v-if="errorHint" class="pet-form__error" data-test="pet-form-error">
          ⚠ {{ errorHint }}
        </div>
        <div class="pet-form__actions">
          <el-button type="primary" native-type="submit" :loading="submitting">
            {{ t('common.save') }}
          </el-button>
          <el-button @click="cancel">{{ t('common.cancel') }}</el-button>
        </div>
      </el-form>
    </el-card>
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

.pet-form {
  &__card {
    max-width: 480px;
  }

  &__avatar-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  &__avatar-preview {
    width: 64px;
    height: 64px;
    border-radius: 6px;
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
    border-radius: 6px;
    color: var(--el-text-color-secondary);
    font-size: 24px;
  }

  &__age-row {
    display: flex;
    gap: 8px;
    width: 100%;
  }

  &__age-value {
    width: 140px;
  }

  &__age-unit {
    width: 100px;
  }

  &__error {
    margin-bottom: 12px;
    font-size: 12px;
    color: var(--el-color-danger);
  }

  &__actions {
    display: flex;
    gap: 8px;
  }
}

:deep(.el-select) {
  width: 100%;
}
</style>
