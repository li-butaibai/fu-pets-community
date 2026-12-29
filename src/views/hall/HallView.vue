<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { hallApi } from '@/api/social/hall'
import { petApi } from '@/api/social/pet'
import { postApi } from '@/api/social/post'
import { followApi } from '@/api/social/follow'
import { useCurrentPetStore } from '@/stores/currentPet'
import { feedback } from '@/utils/feedback'
import PostCard from '@/components/business/PostCard.vue'
import type { ChannelVO, PetSummary, PostDetailVO, PostVO, Species } from '@/api/types/social'

const router = useRouter()
const { t } = useI18n()
const { currentPet } = storeToRefs(useCurrentPetStore())

const channels = ref<ChannelVO[]>([])
const activeKey = ref('RECOMMEND')
const feed = ref<PostVO[]>([])
const loading = ref(false)
const feedLoading = ref(false)
const subscribing = ref(false)

const activeChannel = computed(
  () => channels.value.find((channel) => keyOf(channel) === activeKey.value) ?? null,
)

function keyOf(channel: ChannelVO): string {
  return channel.type === 'SPECIES' ? `SPECIES-${channel.species ?? ''}` : channel.type
}

/** 类型频道可见 = 名下宠物对应种类（默认可见）或已订阅。 */
function isSpeciesVisible(channel: ChannelVO): boolean {
  return channel.defaultVisible || channel.subscribed
}

function toPostVO(post: PostDetailVO, author: PetSummary, badge?: string): PostVO {
  return {
    id: post.id,
    authorPet: {
      id: author.id,
      nickname: author.nickname,
      species: author.species,
      breed: author.breed,
      avatarUrl: author.avatarUrl,
    },
    text: post.text,
    photos: post.photos,
    visibility: post.visibility,
    likeCount: post.likeCount,
    liked: post.liked ?? false,
    followed: post.followed ?? false,
    createdAt: post.createdAt,
    badge,
  }
}

/** 信息流条目只含 authorPetId，逐个解析作者宠物组装 PostVO（同 S05 详情页）。 */
async function resolveAuthors(posts: PostDetailVO[], badge?: string): Promise<PostVO[]> {
  const result: PostVO[] = []
  for (const post of posts) {
    try {
      const author = await petApi.get(post.authorPetId)
      result.push(toPostVO(post, author, badge))
    } catch {
      // 作者宠物解析失败（10003）跳过该条，http 层已提示
    }
  }
  return result
}

async function loadChannels(): Promise<void> {
  loading.value = true
  try {
    channels.value = await hallApi.channels()
    if (!channels.value.some((channel) => keyOf(channel) === activeKey.value)) {
      activeKey.value = 'RECOMMEND'
    }
  } catch {
    // http 层已提示
  } finally {
    loading.value = false
  }
}

async function loadFeed(): Promise<void> {
  const channel = activeChannel.value
  feed.value = []
  if (!channel) return
  const petId = currentPet.value?.id

  feedLoading.value = true
  try {
    if (channel.type === 'RECOMMEND') {
      const posts = await hallApi.feedRecommend(petId)
      feed.value = await resolveAuthors(posts, t('hall.recommendExplore'))
      return
    }
    if (channel.type === 'FOLLOW') {
      if (!currentPet.value) return
      const posts = await hallApi.feedFollow(currentPet.value.id)
      feed.value = await resolveAuthors(posts)
      return
    }
    if (channel.type === 'SPECIES') {
      if (!isSpeciesVisible(channel) || !channel.species) return
      const posts = await hallApi.feedByChannel(channel.species as Species, petId)
      feed.value = await resolveAuthors(posts)
    }
  } catch {
    // http 层已提示
  } finally {
    feedLoading.value = false
  }
}

async function handleLike(post: PostVO): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  try {
    const result = await postApi.like(post.id, currentPet.value.id)
    post.liked = result.liked
    post.likeCount = result.likeCount
  } catch {
    // http 层已提示（40001 被拉黑 / 10003 不存在）
  }
}

async function handleFollow(post: PostVO): Promise<void> {
  if (!currentPet.value) {
    feedback.warning(t('follow.noCurrentPet'))
    return
  }
  try {
    if (post.followed) {
      await followApi.unfollow(post.authorPet.id, currentPet.value.id)
      post.followed = false
    } else {
      const result = await followApi.follow(post.authorPet.id, currentPet.value.id)
      post.followed = result.status === 'FOLLOWING'
    }
  } catch {
    // http 层已提示（40001 被拉黑 / 10003 不存在）
  }
}

async function selectChannel(channel: ChannelVO): Promise<void> {
  activeKey.value = keyOf(channel)
  await loadFeed()
}

async function subscribeChannel(channel: ChannelVO): Promise<void> {
  if (!channel.species) return
  subscribing.value = true
  try {
    await hallApi.subscribe(channel.species as Species)
    channel.subscribed = true
    feedback.success(t('hall.subscribeSuccess'))
    await loadFeed()
  } catch {
    // http 层已提示
  } finally {
    subscribing.value = false
  }
}

async function unsubscribeChannel(channel: ChannelVO): Promise<void> {
  if (!channel.species) return
  subscribing.value = true
  try {
    await hallApi.unsubscribe(channel.species as Species)
    channel.subscribed = false
    feedback.success(t('hall.unsubscribeSuccess'))
    await loadFeed()
  } catch {
    // http 层已提示
  } finally {
    subscribing.value = false
  }
}

function openAuthor(post: PostVO): void {
  void router.push(`/pets/${post.authorPet.id}`)
}

function openPost(post: PostVO): void {
  void router.push(`/posts/${post.id}`)
}

onMounted(() => {
  void loadChannels().then(loadFeed)
})
</script>

<template>
  <div class="page" data-test="hall">
    <div class="page__title">{{ t('menu.hall') }}</div>

    <el-skeleton v-if="loading && channels.length === 0" :rows="3" animated />

    <div v-else class="hall">
      <div class="hall__tabs" data-test="channel-tabs">
        <div
          v-for="channel in channels"
          :key="keyOf(channel)"
          class="hall__tab"
          :class="{ 'hall__tab--active': activeKey === keyOf(channel) }"
          :data-test="`tab-${keyOf(channel)}`"
          @click="selectChannel(channel)"
        >
          {{ channel.name }}
          <span
            v-if="channel.type === 'SPECIES' && !isSpeciesVisible(channel)"
            class="hall__tab-plus"
            data-test="tab-subscribe-badge"
          >
            ＋{{ t('hall.subscribe') }}
          </span>
        </div>
      </div>

      <div class="hall__body">
        <template v-if="activeChannel">
          <template v-if="activeChannel.type === 'RECOMMEND'">
            <div v-if="feed.length" class="feed" data-test="feed-list">
              <PostCard
                v-for="post in feed"
                :key="post.id"
                :post="post"
                @open="openAuthor(post)"
                @follow="handleFollow(post)"
                @like="handleLike(post)"
                @comment="openPost(post)"
              />
            </div>
            <el-empty v-else data-test="recommend-empty" :description="t('hall.recommendEmpty')" />
          </template>

          <template v-else-if="activeChannel.type === 'FOLLOW'">
            <el-empty
              v-if="!currentPet"
              data-test="follow-no-pet"
              :description="t('hall.noCurrentPet')"
            />
            <template v-else>
              <div v-if="feed.length" class="feed" data-test="feed-list">
                <PostCard
                  v-for="post in feed"
                  :key="post.id"
                  :post="post"
                  @open="openAuthor(post)"
                  @follow="handleFollow(post)"
                  @like="handleLike(post)"
                  @comment="openPost(post)"
                />
              </div>
              <el-empty v-else :description="t('hall.followEmpty')" />
            </template>
          </template>

          <template v-else-if="activeChannel.type === 'SPECIES'">
            <div
              v-if="!isSpeciesVisible(activeChannel)"
              class="subscribe"
              data-test="subscribe-prompt"
            >
              <div class="subscribe__icon">🐾</div>
              <div class="subscribe__text">
                {{ t('hall.subscribePrompt', { name: activeChannel.name }) }}
              </div>
              <el-button
                type="primary"
                size="small"
                data-test="channel-subscribe"
                :loading="subscribing"
                @click="subscribeChannel(activeChannel)"
              >
                {{ t('hall.subscribeAction', { name: activeChannel.name }) }}
              </el-button>
            </div>

            <template v-else>
              <div class="hall__toolbar">
                <span class="hall__toolbar-title">{{ activeChannel.name }}</span>
                <el-button
                  v-if="activeChannel.subscribed"
                  link
                  type="primary"
                  size="small"
                  data-test="channel-unsubscribe"
                  :loading="subscribing"
                  @click="unsubscribeChannel(activeChannel)"
                >
                  {{ t('hall.unsubscribe') }}
                </el-button>
              </div>
              <div v-if="feed.length" class="feed" data-test="feed-list">
                <PostCard
                  v-for="post in feed"
                  :key="post.id"
                  :post="post"
                  @open="openAuthor(post)"
                  @follow="handleFollow(post)"
                  @like="handleLike(post)"
                  @comment="openPost(post)"
                />
              </div>
              <el-empty v-else :description="t('hall.feedEmpty')" />
            </template>
          </template>
        </template>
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

.hall {
  max-width: 640px;

  &__tabs {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  &__tab {
    padding: 6px 14px;
    border: 1px solid var(--el-border-color-light);
    border-radius: 16px;
    cursor: pointer;
    font-size: 14px;
    color: var(--el-text-color-regular);

    &--active {
      color: var(--el-color-primary);
      border-color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }

    &-plus {
      margin-left: 4px;
      font-size: 12px;
      color: var(--el-color-primary);
    }
  }

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;

    &-title {
      font-weight: 600;
    }
  }
}

.feed {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.subscribe {
  text-align: center;
  padding: 32px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  background: var(--el-bg-color);

  &__icon {
    font-size: 32px;
    margin-bottom: 8px;
  }

  &__text {
    color: var(--el-text-color-secondary);
    margin-bottom: 12px;
  }
}
</style>
