<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import type { UploadRequestOptions } from 'element-plus'
import { postApi } from '@/api/social/post'
import { uploadImage } from '@/api/social/common'
import { useCurrentPetStore } from '@/stores/currentPet'
import { feedback } from '@/utils/feedback'
import {
  validatePublish,
  toPostPayload,
  POST_PHOTOS_MAX,
  POST_PHOTOS_TOO_MANY_MESSAGE,
} from '@/utils/postForm'
import { SPECIES_LABEL, SPECIES_EMOJI } from '@/constants/social'
import type { PostVisibility } from '@/api/types/social'

const router = useRouter()
const { t } = useI18n()
const currentPetStore = useCurrentPetStore()
const { currentPet } = storeToRefs(currentPetStore)

const text = ref('')
const photos = ref<string[]>([])
const visibility = ref<PostVisibility>('PUBLIC')
const submitting = ref(false)

const speciesText = computed(() => {
  if (!currentPet.value) return ''
  const label = SPECIES_LABEL[currentPet.value.species] ?? ''
  return currentPet.value.breed ? `${label} · ${currentPet.value.breed}` : label
})

async function handlePhotoUpload(options: UploadRequestOptions): Promise<void> {
  if (photos.value.length >= POST_PHOTOS_MAX) {
    feedback.warning(POST_PHOTOS_TOO_MANY_MESSAGE)
    return
  }
  try {
    const result = await uploadImage(options.file)
    photos.value.push(result.url)
  } catch {
    // http 层已提示（20002 图片格式 / 20003 图片过大，由上传端点拦截）
  }
}

function removePhoto(index: number): void {
  photos.value.splice(index, 1)
}

async function handlePublish(): Promise<void> {
  if (!currentPet.value) return
  const error = validatePublish(text.value, photos.value)
  if (error) {
    feedback.warning(error)
    return
  }
  submitting.value = true
  try {
    await postApi.create(
      toPostPayload(currentPet.value.id, text.value, photos.value, visibility.value),
    )
    feedback.success(t('post.publishSuccess'))
    void router.push('/hall')
  } catch {
    // http 层已提示
  } finally {
    submitting.value = false
  }
}

function handleCancel(): void {
  void router.push('/hall')
}
</script>

<template>
  <div class="page" data-test="publish">
    <div class="page__title">{{ t('menu.publish') }}</div>
    <el-card class="publish__card" shadow="never">
      <div v-if="!currentPet" class="publish__no-pet" data-test="no-current-pet">
        {{ t('post.noCurrentPet') }}
      </div>
      <el-form v-else label-position="top" @submit.prevent="handlePublish">
        <el-form-item :label="t('post.currentPet')">
          <span class="publish__pet">
            <span class="publish__pet-emoji">{{ SPECIES_EMOJI[currentPet.species] ?? '🐾' }}</span>
            <span class="publish__pet-name">{{ currentPet.nickname }}</span>
            <span v-if="speciesText" class="publish__pet-breed">{{ speciesText }}</span>
          </span>
        </el-form-item>
        <el-form-item :label="t('post.text')">
          <el-input
            v-model="text"
            type="textarea"
            :rows="4"
            data-test="post-text"
            :placeholder="t('post.textPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('post.photos')">
          <div class="publish__photos">
            <div
              v-for="(photo, index) in photos"
              :key="photo"
              class="publish__photo"
              :data-test="`photo-${index}`"
            >
              <img :src="photo" :alt="`photo-${index}`" />
              <span
                class="publish__photo-remove"
                data-test="photo-remove"
                @click="removePhoto(index)"
              >
                ×
              </span>
            </div>
            <el-upload
              :show-file-list="false"
              :http-request="handlePhotoUpload"
              accept=".jpg,.jpeg,.png,.webp"
              multiple
              class="publish__photo-add"
              data-test="photo-upload"
            >
              <div class="publish__photo-add-inner">＋</div>
            </el-upload>
          </div>
        </el-form-item>
        <el-form-item :label="t('post.visibility')">
          <el-radio-group v-model="visibility" data-test="visibility">
            <el-radio value="PUBLIC">{{ t('post.visibilityPublic') }}</el-radio>
            <el-radio value="FOLLOWERS">{{ t('post.visibilityFollowers') }}</el-radio>
            <el-radio value="PRIVATE">{{ t('post.visibilityPrivate') }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <div class="publish__actions">
          <el-button
            type="primary"
            data-test="post-publish"
            :loading="submitting"
            :disabled="!currentPet"
            @click="handlePublish"
          >
            {{ t('post.publish') }}
          </el-button>
          <el-button data-test="post-cancel" @click="handleCancel">{{
            t('post.cancel')
          }}</el-button>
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

.publish {
  &__card {
    max-width: 640px;
  }

  &__no-pet {
    padding: 24px 0;
    color: var(--el-text-color-secondary);
  }

  &__pet {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  &__pet-emoji {
    font-size: 18px;
  }

  &__pet-name {
    font-weight: 600;
  }

  &__pet-breed {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__photos {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  &__photo {
    position: relative;
    width: 72px;
    height: 72px;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--el-border-color-light);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__photo-remove {
    position: absolute;
    top: 0;
    right: 0;
    width: 18px;
    height: 18px;
    line-height: 16px;
    text-align: center;
    background: rgb(0 0 0 / 50%);
    color: #fff;
    font-size: 14px;
    cursor: pointer;
    border-radius: 0 0 0 6px;
  }

  &__photo-add {
    display: inline-flex;
  }

  &__photo-add-inner {
    width: 72px;
    height: 72px;
    border: 1px dashed var(--el-border-color);
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--el-text-color-placeholder);
    font-size: 22px;
    cursor: pointer;
  }

  &__actions {
    display: flex;
    gap: 8px;
  }
}
</style>
