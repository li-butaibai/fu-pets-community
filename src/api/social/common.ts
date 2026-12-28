import { request } from '@/utils/http'

/** 图片上传通用入口：POST /api/social/files（登录态），返回可访问 URL。 */
export function uploadImage(file: File) {
  const form = new FormData()
  form.append('file', file)
  return request<{ url: string }>({ url: '/social/files', method: 'post', data: form })
}
