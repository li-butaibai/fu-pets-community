import { request } from '@/utils/http'
import type { BreedVO } from '@/api/types/social'

/** 品种主数据查询：GET /api/breeds?species=（无 species 返回全部）。 */
export const breedApi = {
  list(species?: string) {
    return request<BreedVO[]>({
      url: '/breeds',
      method: 'get',
      params: species ? { species } : undefined,
    })
  },
}
