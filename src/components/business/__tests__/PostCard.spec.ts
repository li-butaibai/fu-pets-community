import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PostCard from '@/components/business/PostCard.vue'
import type { PostVO } from '@/api/types/social'

const POST: PostVO = {
  id: 1,
  authorPet: { id: 2, nickname: '旺财', species: 'DOG', breed: '柯基' },
  text: '今天天气好，去公园跑了两圈～',
  visibility: 'PUBLIC',
  likeCount: 32,
  commentCount: 5,
  liked: true,
  createdAt: '2026-12-28T08:00:00Z',
}

describe('PostCard', () => {
  it('渲染作者昵称与正文', () => {
    const wrapper = mount(PostCard, { props: { post: POST } })
    expect(wrapper.text()).toContain('旺财')
    expect(wrapper.text()).toContain('今天天气好，去公园跑了两圈～')
  })

  it('点赞/评论/关注/打开均派发对应事件', async () => {
    const wrapper = mount(PostCard, { props: { post: POST } })

    await wrapper.get('[data-test="like"]').trigger('click')
    await wrapper.get('[data-test="comment"]').trigger('click')
    await wrapper.get('[data-test="follow"]').trigger('click')
    await wrapper.get('[data-test="author"]').trigger('click')

    expect(wrapper.emitted('like')).toHaveLength(1)
    expect(wrapper.emitted('comment')).toHaveLength(1)
    expect(wrapper.emitted('follow')).toHaveLength(1)
    expect(wrapper.emitted('open')).toHaveLength(1)
  })

  it('有 badge 时渲染徽标，无 badge 时不渲染', () => {
    const withBadge = mount(PostCard, { props: { post: { ...POST, badge: '推荐·探索' } } })
    expect(withBadge.get('[data-test="post-badge"]').text()).toBe('推荐·探索')

    const withoutBadge = mount(PostCard, { props: { post: POST } })
    expect(withoutBadge.find('[data-test="post-badge"]').exists()).toBe(false)
  })

  it('liked=true 时点赞按钮带高亮 class，false 不带', () => {
    const liked = mount(PostCard, { props: { post: { ...POST, liked: true } } })
    expect(liked.get('[data-test="like"]').classes()).toContain('post__action--liked')

    const notLiked = mount(PostCard, { props: { post: { ...POST, liked: false } } })
    expect(notLiked.get('[data-test="like"]').classes()).not.toContain('post__action--liked')
  })

  it('followed=true 时关注按钮显示「已关注」，false 显示「关注」', () => {
    const followed = mount(PostCard, { props: { post: { ...POST, followed: true } } })
    expect(followed.get('[data-test="follow"]').text()).toBe('已关注')

    const notFollowed = mount(PostCard, { props: { post: { ...POST, followed: false } } })
    expect(notFollowed.get('[data-test="follow"]').text()).toBe('关注')
  })
})
