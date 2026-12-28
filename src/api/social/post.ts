import { request } from '@/utils/http'
import type { CommentPayload, PostCommentVO, PostPayload, PostVO } from '@/api/types/social'

export const postApi = {
  create(payload: PostPayload) {
    return request<PostVO>({ url: '/posts', method: 'post', data: payload })
  },
  get(id: number) {
    return request<PostVO>({ url: `/posts/${id}`, method: 'get' })
  },
  remove(id: number) {
    return request<void>({ url: `/posts/${id}`, method: 'delete' })
  },
  like(id: number) {
    return request<void>({ url: `/posts/${id}/like`, method: 'post' })
  },
  addComment(id: number, payload: CommentPayload) {
    return request<PostCommentVO>({ url: `/posts/${id}/comments`, method: 'post', data: payload })
  },
  replyComment(id: number, payload: CommentPayload) {
    return request<PostCommentVO>({ url: `/comments/${id}/reply`, method: 'post', data: payload })
  },
  removeComment(id: number) {
    return request<void>({ url: `/comments/${id}`, method: 'delete' })
  },
}
