<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { postApi } from '@/api/social/post'
import { petApi } from '@/api/social/pet'
import { followApi } from '@/api/social/follow'
import { useCurrentPetStore } from '@/stores/currentPet'
import { feedback } from '@/utils/feedback'
import { validateComment, COMMENT_TOO_LONG_MESSAGE } from '@/utils/postForm'
import { SPECIES_EMOJI } from '@/constants/social'
import { formatDate } from '@/utils/format'
import PostCard from '@/components/business/PostCard.vue'
import ReportDialog from '@/components/business/ReportDialog.vue'
import type { CommentVO, PetSummary, PostCommentVO, PostDetailVO, PostVO } from '@/api/types/social'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const currentPetStore = useCurrentPetStore()
const { currentPet } = storeToRefs(currentPetStore)

const postId = computed(() => Number(route.params.id))

const loading = ref(false)
const detail = ref<PostDetailVO | null>(null)
const authorPet = ref<PetSummary | null>(null)
const mineIds = ref<number[]>([])
const liked = ref(false)
const followed = ref(false)
const likeCount = ref(0)
const comments = ref<PostCommentVO[]>([])
const commentText = ref('')
const replyText = ref('')
const replyingId = ref<number | null>(null)
const sending = ref(false)
const commentInputRef = ref()

const postVO = computed<PostVO | null>(() => {
  if (!detail.value || !authorPet.value) return null
  return {
    id: detail.value.id,
    authorPet: authorPet.value,
    text: detail.value.text,
    photos: detail.value.photos,
    visibility: detail.value.visibility,
    likeCount: likeCount.value,
    commentCount: comments.value.length,
    liked: liked.value,
    followed: followed.value,
    createdAt: detail.value.createdAt,
  }
})

const isMine = computed(
  () => detail.value != null && mineIds.value.includes(detail.value.authorPetId),
)
const topLevelComments = computed(() => comments.value.filter((c) => c.parentId == null))

function repliesOf(parentId: number): PostCommentVO[] {
  return comments.value.filter((c) => c.parentId === parentId)
}

function isMineComment(comment: PostCommentVO): boolean {
  return mineIds.value.includes(comment.authorPet.id)
}

function commentEmoji(comment: PostCommentVO): string {
  return SPECIES_EMOJI[comment.authorPet.species] ?? '🐾'
}

function timeText(comment: PostCommentVO): string {
  return comment.createdAt ? formatDate(comment.createdAt, 'MM-DD HH:mm') : ''
}

function toCommentDisplay(comment: CommentVO, author: PetSummary): PostCommentVO {
  return {
    id: comment.id,
    postId: comment.postId,
    authorPet: author,
    parentId: comment.parentId,
    content: comment.content,
    createdAt: comment.createdAt,
  }
}

/** 拉取历史评论（顶层+回复同列）后逐个解析作者，按后端 created_at 升序回填。 */
async function resolveComments(list: CommentVO[]): Promise<PostCommentVO[]> {
  const result: PostCommentVO[] = []
  for (const comment of list) {
    try {
      const author = await petApi.get(comment.authorPetId)
      result.push(
        toCommentDisplay(comment, {
          id: author.id,
          nickname: author.nickname,
          species: author.species,
          breed: author.breed,
          avatarUrl: author.avatarUrl,
        }),
      )
    } catch {
      // 作者解析失败（10003）跳过该条，http 层已提示
    }
  }
  return result
}

onMounted(() => {
  void load()
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const [post, mine, commentList] = await Promise.all([
      postApi.get(postId.value, currentPet.value?.id),
      petApi.listMine(),
      postApi.listComments(postId.value),
    ])
    detail.value = post
    likeCount.value = post.likeCount
    liked.value = post.liked ?? false
    followed.value = post.followed ?? false
    mineIds.value = mine.map((item) => item.id)
    const author = await petApi.get(post.authorPetId)
    authorPet.value = {
      id: author.id,
      nickname: author.nickname,
      species: author.species,
      breed: author.breed,
      avatarUrl: author.avatarUrl,
    }
    comments.value = await resolveComments(commentList)
  } catch {
    // http 层已提示（10003 资源不存在）
  } finally {
    loading.value = false
  }
}

async function handleLike(): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  try {
    const result = await postApi.like(postId.value, currentPet.value.id)
    liked.value = result.liked
    likeCount.value = result.likeCount
  } catch {
    // http 层已提示（40001 被拉黑 / 10003 不存在）
  }
}

async function handleFollow(): Promise<void> {
  if (!currentPet.value || !authorPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  try {
    if (followed.value) {
      await followApi.unfollow(authorPet.value.id, currentPet.value.id)
      followed.value = false
    } else {
      const result = await followApi.follow(authorPet.value.id, currentPet.value.id)
      followed.value = result.status === 'FOLLOWING'
    }
  } catch {
    // http 层已提示（40001 被拉黑 / 10003 不存在）
  }
}

async function handleComment(): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  const content = commentText.value.trim()
  if (!content) return
  if (validateComment(content)) {
    feedback.warning(COMMENT_TOO_LONG_MESSAGE)
    return
  }
  sending.value = true
  try {
    const created = await postApi.addComment(postId.value, { petId: currentPet.value.id, content })
    comments.value.push(toCommentDisplay(created, currentPet.value))
    commentText.value = ''
  } catch {
    // http 层已提示（40001 / 30003）
  } finally {
    sending.value = false
  }
}

function toggleReply(commentId: number): void {
  replyingId.value = replyingId.value === commentId ? null : commentId
  replyText.value = ''
}

async function handleReply(parent: PostCommentVO): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  const content = replyText.value.trim()
  if (!content) return
  if (validateComment(content)) {
    feedback.warning(COMMENT_TOO_LONG_MESSAGE)
    return
  }
  sending.value = true
  try {
    const created = await postApi.replyComment(parent.id, { petId: currentPet.value.id, content })
    comments.value.push(toCommentDisplay(created, currentPet.value))
    replyText.value = ''
    replyingId.value = null
  } catch {
    // http 层已提示（40001 / 10004 / 30003）
  } finally {
    sending.value = false
  }
}

async function handleRemoveComment(comment: PostCommentVO): Promise<void> {
  try {
    await postApi.removeComment(comment.id)
    comments.value = comments.value.filter((c) => c.id !== comment.id && c.parentId !== comment.id)
  } catch {
    // http 层已提示（10002 / 10003）
  }
}

async function handleRemovePost(): Promise<void> {
  try {
    await postApi.remove(postId.value)
    feedback.success(t('post.deleteSuccess'))
    void router.push('/hall')
  } catch {
    // http 层已提示（10002 / 10003）
  }
}

function openAuthor(): void {
  if (authorPet.value) void router.push(`/pets/${authorPet.value.id}`)
}

function focusComment(): void {
  commentInputRef.value?.focus?.()
}
</script>

<template>
  <div class="page" data-test="post-detail">
    <div class="page__title">{{ t('menu.postDetail') }}</div>
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!postVO" :description="t('post.loadFailed')" />
    <div v-else class="detail">
      <PostCard
        :post="postVO"
        @like="handleLike"
        @follow="handleFollow"
        @comment="focusComment"
        @open="openAuthor"
      />

      <div class="detail__toolbar">
        <span class="detail__comments-title">{{ t('post.comments') }} {{ comments.length }}</span>
        <span class="detail__toolbar-actions">
          <el-button
            v-if="isMine"
            data-test="post-delete"
            type="danger"
            link
            @click="handleRemovePost"
          >
            {{ t('post.delete') }}
          </el-button>
          <ReportDialog v-else target-type="POST" :target-id="postId" />
        </span>
      </div>

      <div class="detail__composer">
        <el-input
          ref="commentInputRef"
          v-model="commentText"
          type="textarea"
          :rows="2"
          data-test="comment-input"
          :placeholder="t('post.commentPlaceholder')"
        />
        <el-button
          type="primary"
          data-test="comment-send"
          :loading="sending"
          :disabled="!currentPet"
          @click="handleComment"
        >
          {{ t('post.send') }}
        </el-button>
      </div>

      <el-empty v-if="topLevelComments.length === 0" :description="t('post.noComments')" />

      <div
        v-for="comment in topLevelComments"
        :key="comment.id"
        class="comment"
        :data-test="`comment-${comment.id}`"
      >
        <div class="comment__row">
          <div class="comment__avatar">{{ commentEmoji(comment) }}</div>
          <div class="comment__body">
            <div class="comment__head">
              <span class="comment__author">{{ comment.authorPet.nickname }}</span>
              <span class="comment__time">{{ timeText(comment) }}</span>
            </div>
            <div class="comment__content">{{ comment.content }}</div>
            <div class="comment__actions">
              <el-button
                link
                type="primary"
                size="small"
                :data-test="`reply-btn-${comment.id}`"
                @click="toggleReply(comment.id)"
              >
                {{ t('post.reply') }}
              </el-button>
              <el-button
                v-if="isMineComment(comment)"
                link
                type="danger"
                size="small"
                :data-test="`comment-delete-${comment.id}`"
                @click="handleRemoveComment(comment)"
              >
                {{ t('post.delete') }}
              </el-button>
            </div>
            <div v-if="replyingId === comment.id" class="comment__reply-box">
              <el-input
                v-model="replyText"
                type="textarea"
                :rows="2"
                data-test="reply-input"
                :placeholder="t('post.replyPlaceholder')"
              />
              <el-button
                type="primary"
                size="small"
                data-test="reply-send"
                :loading="sending"
                @click="handleReply(comment)"
              >
                {{ t('post.send') }}
              </el-button>
            </div>
          </div>
        </div>

        <div
          v-for="reply in repliesOf(comment.id)"
          :key="reply.id"
          class="comment comment--reply"
          :data-test="`reply-${reply.id}`"
        >
          <div class="comment__avatar">{{ commentEmoji(reply) }}</div>
          <div class="comment__body">
            <div class="comment__head">
              <span class="comment__author">{{ reply.authorPet.nickname }}</span>
              <span class="comment__time">{{ timeText(reply) }}</span>
            </div>
            <div class="comment__content">{{ reply.content }}</div>
            <div class="comment__actions">
              <el-button
                v-if="isMineComment(reply)"
                link
                type="danger"
                size="small"
                :data-test="`comment-delete-${reply.id}`"
                @click="handleRemoveComment(reply)"
              >
                {{ t('post.delete') }}
              </el-button>
            </div>
          </div>
        </div>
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
}

.detail {
  max-width: 640px;

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 16px;
    margin-bottom: 8px;
  }

  &__comments-title {
    font-weight: 600;
  }

  &__toolbar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__composer {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin-bottom: 16px;

    :deep(.el-textarea) {
      flex: 1;
    }
  }
}

.comment {
  padding: 12px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &--reply {
    margin-left: 40px;
    padding: 8px 12px;
    background: var(--el-bg-color-page);
    border-radius: 6px;
    border-bottom: none;
  }

  &__row {
    display: flex;
    gap: 12px;
  }

  &__avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 2px;
  }

  &__author {
    font-weight: 600;
    font-size: 13px;
  }

  &__time {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__content {
    font-size: 14px;
    margin-bottom: 4px;
  }

  &__actions {
    display: flex;
    gap: 8px;
  }

  &__reply-box {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin-top: 8px;

    :deep(.el-textarea) {
      flex: 1;
    }
  }
}
</style>
