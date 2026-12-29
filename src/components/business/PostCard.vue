<script setup lang="ts">
import { computed } from 'vue'
import type { PostVO } from '@/api/types/social'
import { SPECIES_EMOJI } from '@/constants/social'

const props = defineProps<{ post: PostVO }>()

const emit = defineEmits<{
  (e: 'like'): void
  (e: 'comment'): void
  (e: 'follow'): void
  (e: 'open'): void
}>()

const avatarEmoji = computed(() => SPECIES_EMOJI[props.post.authorPet.species] ?? '🐾')
</script>

<template>
  <article class="post">
    <div class="post__avatar" data-test="author-avatar" @click="emit('open')">
      <img
        v-if="post.authorPet.avatarUrl"
        :src="post.authorPet.avatarUrl"
        :alt="post.authorPet.nickname"
      />
      <span v-else>{{ avatarEmoji }}</span>
    </div>
    <div class="post__body">
      <div class="post__head">
        <span class="post__name" data-test="author" @click="emit('open')">
          {{ post.authorPet.nickname }}
        </span>
        <span v-if="post.badge" class="post__badge" data-test="post-badge">{{ post.badge }}</span>
        <span class="post__meta">{{ post.authorPet.breed }}</span>
      </div>
      <div v-if="post.text" class="post__text">{{ post.text }}</div>
      <div v-if="post.photos?.length" class="post__photos">
        <img
          v-for="(photo, index) in post.photos"
          :key="index"
          :src="photo"
          :alt="`${post.authorPet.nickname} 的照片`"
          class="post__photo"
        />
      </div>
      <div class="post__actions">
        <span data-test="like" :class="{ 'post__action--liked': post.liked }" @click="emit('like')">
          ❤ {{ post.likeCount ?? 0 }}
        </span>
        <span data-test="comment" @click="emit('comment')">💬 {{ post.commentCount ?? 0 }}</span>
        <span
          data-test="follow"
          class="post__follow"
          :class="{ 'post__action--followed': post.followed }"
          @click="emit('follow')"
        >
          {{ post.followed ? '已关注' : '关注' }}
        </span>
      </div>
    </div>
  </article>
</template>

<style scoped lang="scss">
.post {
  display: flex;
  gap: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(31 35 41 / 4%);
  padding: 14px;

  &__avatar {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    flex-shrink: 0;
    cursor: pointer;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  &__name {
    font-weight: 600;
    cursor: pointer;
  }

  &__badge {
    font-size: 12px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 4px;
    padding: 1px 6px;
    flex-shrink: 0;
  }

  &__meta {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__text {
    margin-bottom: 8px;
  }

  &__photos {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }

  &__photo {
    height: 120px;
    border-radius: 6px;
  }

  &__actions {
    display: flex;
    gap: 16px;
    font-size: 13px;
    color: var(--el-text-color-secondary);

    span {
      cursor: pointer;
    }
  }

  &__action--liked {
    color: var(--el-color-danger);
  }

  &__follow {
    color: var(--el-color-primary);
  }

  &__action--followed {
    color: var(--el-text-color-secondary);
  }
}
</style>
