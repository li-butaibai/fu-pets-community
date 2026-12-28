import type { PostPayload, PostVisibility } from '@/api/types/social'

export const POST_EMPTY_MESSAGE = '请填写内容或添加照片'
export const POST_PHOTOS_TOO_MANY_MESSAGE = '最多上传 9 张照片'
export const COMMENT_TOO_LONG_MESSAGE = '字数超出限制'
export const POST_PHOTOS_MAX = 9
export const COMMENT_MAX = 500

/**
 * 发布预校验（用户侧提示，规则以服务端为准）：文字与照片至少一项非空、照片 ≤9。
 * 文案与后端错误码 message 一致（30001 / 30002）。
 */
export function validatePublish(text: string, photos: string[]): string | null {
  if (text.trim() === '' && photos.length === 0) return POST_EMPTY_MESSAGE
  if (photos.length > POST_PHOTOS_MAX) return POST_PHOTOS_TOO_MANY_MESSAGE
  return null
}

/** 把发布表单转成后端 PostPayload：文本 trim，空白文本剔除。 */
export function toPostPayload(
  petId: number,
  text: string,
  photos: string[],
  visibility: PostVisibility,
): PostPayload {
  const trimmed = text.trim()
  return { petId, text: trimmed || undefined, photos, visibility }
}

/** 评论预校验：>500 字返回文案（30003），否则通过。 */
export function validateComment(content: string): string | null {
  if (content.length > COMMENT_MAX) return COMMENT_TOO_LONG_MESSAGE
  return null
}
