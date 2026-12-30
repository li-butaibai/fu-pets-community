import { request } from '@/utils/http'
import type {
  CommentPayload,
  CommentVO,
  LikeResult,
  PostDetailVO,
  PostPayload,
} from '@/api/types/social'

export const postApi = {
  create(payload: PostPayload) {
    return request<PostDetailVO>({ url: '/posts', method: 'post', data: payload })
  },
  get(id: number, petId?: number) {
    return request<PostDetailVO>({
      url: `/posts/${id}`,
      method: 'get',
      ...(petId != null ? { params: { petId } } : {}),
    })
  },
  remove(id: number) {
    return request<void>({ url: `/posts/${id}`, method: 'delete' })
  },
  listComments(id: number) {
    return request<CommentVO[]>({ url: `/posts/${id}/comments`, method: 'get' })
  },
  like(id: number, petId: number) {
    return request<LikeResult>({ url: `/posts/${id}/like`, method: 'post', data: { petId } })
  },
  addComment(id: number, payload: CommentPayload) {
    return request<CommentVO>({ url: `/posts/${id}/comments`, method: 'post', data: payload })
  },
  replyComment(id: number, payload: CommentPayload) {
    return request<CommentVO>({ url: `/comments/${id}/reply`, method: 'post', data: payload })
  },
  removeComment(id: number) {
    return request<void>({ url: `/comments/${id}`, method: 'delete' })
  },
}
