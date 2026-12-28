<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { petApi } from '@/api/social/pet'
import { walkApi } from '@/api/social/walk'
import { loadCityOptions, loadDistrictOptions } from '@/utils/walkRegion'
import { toWalkPayload, validateWalkForm, type WalkFormState } from '@/utils/walkForm'
import { feedback } from '@/utils/feedback'
import type { RegionVO } from '@/api/types/region'

const router = useRouter()
const { t } = useI18n()

const dogs = ref<Array<{ id: number; nickname: string; breed?: string }>>([])
const cities = ref<RegionVO[]>([])
const districts = ref<RegionVO[]>([])
const loading = ref(false)
const submitting = ref(false)
const errorHint = ref('')

const form = reactive<WalkFormState>({
  petId: null,
  date: '',
  time: '',
  city: '',
  district: '',
  location: '',
  note: '',
  maxPets: null,
})

const hasDog = computed(() => dogs.value.length > 0)

const timeOptions = ['07:00', '08:00', '09:00', '15:00', '16:00', '19:00', '20:00']

onMounted(async () => {
  loading.value = true
  try {
    const [mine, cityOptions] = await Promise.all([petApi.listMine(), loadCityOptions()])
    dogs.value = mine.filter((pet) => pet.species === 'DOG')
    cities.value = cityOptions
    if (dogs.value.length > 0) form.petId = dogs.value[0].id
  } catch {
    // http 层已提示
  } finally {
    loading.value = false
  }
})

async function onCityChange(name: string): Promise<void> {
  form.district = ''
  districts.value = []
  const city = cities.value.find((option) => option.name === name)
  if (!city) return
  try {
    districts.value = await loadDistrictOptions(city.code)
  } catch {
    districts.value = []
  }
}

function onMapPick(): void {
  feedback.info(t('walk.mapPickHint'))
}

async function onSubmit(): Promise<void> {
  const message = validateWalkForm(form)
  if (message) {
    errorHint.value = message
    feedback.warning(message)
    return
  }
  errorHint.value = ''
  submitting.value = true
  try {
    await walkApi.create(toWalkPayload(form))
    feedback.success(t('walk.createSuccess'))
    await router.push('/walk')
  } catch {
    // http 层已提示（50001 / 50002 / 50008）
  } finally {
    submitting.value = false
  }
}

function cancel(): void {
  void router.push('/walk')
}
</script>

<template>
  <div class="page" data-test="walk-create">
    <div class="page__title">{{ t('menu.walkCreate') }}</div>
    <el-card class="walk-create__card" shadow="never">
      <el-skeleton v-if="loading" :rows="4" animated />
      <el-empty v-else-if="!hasDog" data-test="walk-no-dog" :description="t('walk.needDog')" />
      <el-form v-else label-position="top" @submit.prevent="onSubmit">
        <el-form-item :label="t('walk.initiatePet')">
          <el-select v-model="form.petId" data-test="walk-pet" class="walk-create__select">
            <el-option
              v-for="dog in dogs"
              :key="dog.id"
              :value="dog.id"
              :label="dog.breed ? `${dog.nickname}（${dog.breed}）` : dog.nickname"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('walk.dateTime')" required>
          <div class="walk-create__row">
            <el-input
              v-model="form.date"
              data-test="walk-date"
              placeholder="YYYY-MM-DD"
              class="walk-create__date"
            />
            <el-select v-model="form.time" data-test="walk-time" class="walk-create__time">
              <el-option
                v-for="option in timeOptions"
                :key="option"
                :value="option"
                :label="option"
              />
            </el-select>
          </div>
        </el-form-item>
        <el-form-item :label="t('walk.cityDistrict')" required>
          <div class="walk-create__row">
            <el-select
              v-model="form.city"
              data-test="walk-city"
              :placeholder="t('walk.city')"
              class="walk-create__city"
              @change="onCityChange"
            >
              <el-option
                v-for="city in cities"
                :key="city.code"
                :value="city.name"
                :label="city.name"
              />
            </el-select>
            <el-select
              v-model="form.district"
              data-test="walk-district"
              :placeholder="t('walk.district')"
              class="walk-create__district"
            >
              <el-option
                v-for="district in districts"
                :key="district.code"
                :value="district.name"
                :label="district.name"
              />
            </el-select>
          </div>
        </el-form-item>
        <el-form-item :label="t('walk.location')" required>
          <div class="walk-create__row">
            <el-input
              v-model="form.location"
              data-test="walk-location"
              :placeholder="t('walk.locationPlaceholder')"
              class="walk-create__location"
            />
            <el-button data-test="walk-map-pick" @click="onMapPick">{{
              t('walk.mapPick')
            }}</el-button>
          </div>
        </el-form-item>
        <el-form-item :label="t('walk.note')">
          <el-input
            v-model="form.note"
            data-test="walk-note"
            type="textarea"
            :rows="2"
            :placeholder="t('walk.notePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('walk.maxPets')">
          <el-input-number
            v-model="form.maxPets"
            data-test="walk-max"
            :min="1"
            :max="100"
            :placeholder="t('walk.maxPetsPlaceholder')"
            class="walk-create__max"
          />
        </el-form-item>
        <div v-if="errorHint" class="walk-create__error" data-test="walk-form-error">
          ⚠ {{ errorHint }}
        </div>
        <div class="walk-create__actions">
          <el-button type="primary" :loading="submitting" data-test="walk-submit" @click="onSubmit">
            {{ t('walk.submit') }}
          </el-button>
          <el-button @click="cancel">{{ t('walk.cancel') }}</el-button>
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

.walk-create {
  &__card {
    max-width: 520px;
  }

  &__row {
    display: flex;
    gap: 8px;
    width: 100%;
  }

  &__select,
  &__location {
    width: 100%;
  }

  &__date {
    width: 180px;
  }

  &__time {
    width: 150px;
  }

  &__city {
    width: 150px;
  }

  &__district {
    width: 170px;
  }

  &__max {
    width: 180px;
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
</style>
