import { request } from '@/utils/http'
import type { ItemListParams, ItemPayload, ItemVO } from './types/item'

export const itemApi = {
  list(params: ItemListParams) {
    return request<PageResult<ItemVO>>({ url: '/items', method: 'get', params, dedupe: true })
  },
  create(payload: ItemPayload) {
    return request<ItemVO>({ url: '/items', method: 'post', data: payload })
  },
  update(id: string, payload: ItemPayload) {
    return request<ItemVO>({ url: `/items/${id}`, method: 'put', data: payload })
  },
  remove(id: string) {
    return request<void>({ url: `/items/${id}`, method: 'delete' })
  },
}
