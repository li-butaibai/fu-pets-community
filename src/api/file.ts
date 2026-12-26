import { request } from '@/utils/http'
import type { FileUploadResult } from './types/file'

export const fileApi = {
  upload(file: File) {
    const form = new FormData()
    form.append('file', file)
    return request<FileUploadResult>({ url: '/files', method: 'post', data: form })
  },
}
