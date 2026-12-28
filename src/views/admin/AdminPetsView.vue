<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/social/admin'
import { PET_STATUS_LABEL, PET_STATUS_TAG, SPECIES_LABEL } from '@/constants/social'
import type { AdminPetListParams, AdminPetVO, Species } from '@/api/types/social'

const router = useRouter()
const { t } = useI18n()

const list = ref<AdminPetVO[]>([])
const loading = ref(false)
const ownerKeyword = ref('')
const region = ref('')
const species = ref<Species | undefined>(undefined)
const breed = ref('')

const speciesOptions = (['DOG', 'CAT', 'OTHER'] as const).map((value) => ({
  value,
  label: SPECIES_LABEL[value],
}))

onMounted(() => {
  void load()
})

function buildParams(): AdminPetListParams {
  const params: AdminPetListParams = {}
  if (ownerKeyword.value.trim()) params.ownerKeyword = ownerKeyword.value.trim()
  if (region.value.trim()) params.region = region.value.trim()
  if (species.value) params.species = species.value
  if (breed.value.trim()) params.breed = breed.value.trim()
  return params
}

async function load(): Promise<void> {
  loading.value = true
  try {
    list.value = await adminApi.listPets(buildParams())
  } catch {
    // http 层已提示（70001 / 10004）
  } finally {
    loading.value = false
  }
}

function search(): void {
  void load()
}

function reset(): void {
  ownerKeyword.value = ''
  region.value = ''
  species.value = undefined
  breed.value = ''
  void load()
}

function openDetail(pet: AdminPetVO): void {
  void router.push(`/pets/${pet.id}`)
}

function speciesText(value: Species): string {
  return SPECIES_LABEL[value] ?? value
}

function statusLabel(value?: string): string {
  if (!value) return '-'
  return PET_STATUS_LABEL[value as keyof typeof PET_STATUS_LABEL] ?? value
}

function statusTag(value?: string): 'success' | 'danger' | 'info' {
  if (!value) return 'info'
  return PET_STATUS_TAG[value as keyof typeof PET_STATUS_TAG] ?? 'info'
}

function ownerLabel(pet: AdminPetVO): string {
  return [pet.ownerUsername, pet.ownerPhone].filter(Boolean).join(' / ') || '-'
}
</script>

<template>
  <div class="page" data-test="admin-pets">
    <div class="page__title">{{ t('menu.adminPets') }}</div>

    <div class="admin-toolbar">
      <el-input
        v-model="ownerKeyword"
        data-test="admin-pets-search"
        :placeholder="t('admin.searchPlaceholder')"
        clearable
        @keyup.enter="search"
      />
      <el-input
        v-model="region"
        data-test="admin-pets-region"
        :placeholder="t('admin.regionPlaceholder')"
        clearable
        @keyup.enter="search"
      />
      <el-select
        v-model="species"
        data-test="admin-pets-species"
        :placeholder="t('admin.species')"
        clearable
        class="admin-toolbar__select"
      >
        <el-option
          v-for="opt in speciesOptions"
          :key="opt.value"
          :value="opt.value"
          :label="opt.label"
        />
      </el-select>
      <el-input
        v-model="breed"
        data-test="admin-pets-breed"
        :placeholder="t('admin.breedPlaceholder')"
        clearable
        @keyup.enter="search"
      />
      <el-button type="primary" data-test="admin-pets-submit" @click="search">
        {{ t('common.search') }}
      </el-button>
      <el-button data-test="admin-pets-reset" @click="reset">{{ t('common.reset') }}</el-button>
    </div>

    <el-skeleton v-if="loading && list.length === 0" :rows="3" animated />

    <table v-else-if="list.length" class="admin-table">
      <thead>
        <tr>
          <th>{{ t('admin.pet') }}</th>
          <th>{{ t('admin.owner') }}</th>
          <th>{{ t('admin.speciesBreed') }}</th>
          <th>{{ t('admin.region') }}</th>
          <th>{{ t('common.status') }}</th>
          <th>{{ t('common.actions') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="pet in list" :key="pet.id" data-test="admin-pets-row">
          <td>{{ pet.nickname }}</td>
          <td>{{ ownerLabel(pet) }}</td>
          <td>{{ speciesText(pet.species) }} · {{ pet.breed || '-' }}</td>
          <td>{{ pet.city || '-' }}</td>
          <td>
            <el-tag :type="statusTag(pet.status)" size="small">{{
              statusLabel(pet.status)
            }}</el-tag>
          </td>
          <td>
            <el-button data-test="admin-pets-detail" size="small" @click="openDetail(pet)">
              {{ t('admin.detail') }}
            </el-button>
          </td>
        </tr>
      </tbody>
    </table>

    <el-empty v-else data-test="admin-pets-empty" :description="t('admin.noResult')" />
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
    width: 110px;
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
