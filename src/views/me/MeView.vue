<script setup lang="ts">
import { computed, onActivated, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import PetCard from '@/components/business/PetCard.vue'
import { petApi } from '@/api/social/pet'
import { useCurrentPetStore } from '@/stores/currentPet'
import { SPECIES_LABEL } from '@/constants/social'
import type { PetVO } from '@/api/types/social'

const router = useRouter()
const { t } = useI18n()
const currentPetStore = useCurrentPetStore()
const { currentPet } = storeToRefs(currentPetStore)

const pets = ref<PetVO[]>([])
const loading = ref(false)

async function load(): Promise<void> {
  loading.value = true
  try {
    pets.value = await petApi.listMine()
  } catch {
    pets.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)
onActivated(load)

const currentPetText = computed(() => {
  const pet = currentPet.value
  if (!pet) return t('pet.noCurrentPet')
  const label = SPECIES_LABEL[pet.species] ?? ''
  return pet.breed ? `${pet.nickname}（${label} · ${pet.breed}）` : `${pet.nickname}（${label}）`
})

function openProfile(pet: PetVO): void {
  void router.push(`/pets/${pet.id}`)
}

function addPet(): void {
  void router.push('/pets/new')
}
</script>

<template>
  <div class="page" data-test="me-page">
    <div class="page__title">{{ t('menu.me') }}</div>
    <el-card class="me__current" shadow="never">
      <span
        >{{ t('pet.currentPet') }}：<b data-test="current-pet-name">{{ currentPetText }}</b></span
      >
    </el-card>
    <div class="page__section">{{ t('pet.myPets') }}</div>
    <el-skeleton v-if="loading" :rows="2" animated />
    <el-empty v-else-if="pets.length === 0" :description="t('pet.noPets')" />
    <div v-else class="pet-grid">
      <PetCard
        v-for="pet in pets"
        :key="pet.id"
        :pet="pet"
        :current="pet.id === currentPet?.id"
        @click="openProfile(pet)"
      />
      <div class="pet-card-add" data-test="add-pet" @click="addPet">
        <div class="pet-card-add__plus">＋</div>
        <div class="pet-card-add__label">{{ t('pet.addPet') }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  &__title {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 16px;
  }

  &__section {
    font-size: 16px;
    font-weight: 600;
    margin: 16px 0 12px;
  }
}

.me {
  &__current {
    max-width: 480px;
  }
}

.pet-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
  max-width: 960px;
}

.pet-card-add {
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 128px;

  &:hover {
    border-color: var(--el-color-primary);
  }

  &__plus {
    font-size: 32px;
    color: var(--el-text-color-secondary);
    margin-bottom: 4px;
  }

  &__label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
</style>
