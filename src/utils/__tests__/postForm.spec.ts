import { describe, it, expect } from 'vitest'
import {
  validatePublish,
  validateComment,
  toPostPayload,
  POST_EMPTY_MESSAGE,
  POST_PHOTOS_TOO_MANY_MESSAGE,
  COMMENT_TOO_LONG_MESSAGE,
  POST_PHOTOS_MAX,
} from '@/utils/postForm'

describe('postForm 发布/评论校验', () => {
  it('文字与照片皆空 → 请填写内容或添加照片', () => {
    expect(validatePublish('', [])).toBe(POST_EMPTY_MESSAGE)
    expect(validatePublish('   ', [])).toBe(POST_EMPTY_MESSAGE)
  })

  it('仅文字或仅照片通过', () => {
    expect(validatePublish('今天天气好', [])).toBeNull()
    expect(validatePublish('', ['/a.png'])).toBeNull()
  })

  it('照片超过 9 张 → 最多上传 9 张照片', () => {
    const photos = Array.from({ length: POST_PHOTOS_MAX + 1 }, (_, i) => `/p${i}.png`)
    expect(validatePublish('', photos)).toBe(POST_PHOTOS_TOO_MANY_MESSAGE)
    expect(validatePublish('', photos.slice(0, POST_PHOTOS_MAX))).toBeNull()
  })

  it('toPostPayload trim 文本并组装 petId/photos/visibility', () => {
    expect(toPostPayload(1, '  你好  ', [], 'PUBLIC')).toEqual({
      petId: 1,
      text: '你好',
      photos: [],
      visibility: 'PUBLIC',
    })
    expect(toPostPayload(1, '', [], 'PRIVATE').text).toBeUndefined()
    expect(toPostPayload(2, 'x', ['/a.png'], 'FOLLOWERS')).toEqual({
      petId: 2,
      text: 'x',
      photos: ['/a.png'],
      visibility: 'FOLLOWERS',
    })
  })

  it('评论 ≤500 通过、>500 → 字数超出限制', () => {
    expect(validateComment('a'.repeat(500))).toBeNull()
    expect(validateComment('a'.repeat(501))).toBe(COMMENT_TOO_LONG_MESSAGE)
  })
})
