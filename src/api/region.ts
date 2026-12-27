import { request } from '@/utils/http'
import type { RegionVO } from './types/region'

export const regionApi = {
  list(parentCode?: string) {
    return request<RegionVO[]>({
      url: '/regions',
      method: 'get',
      params: parentCode ? { parentCode } : undefined,
      dedupe: true,
    })
  },
}
