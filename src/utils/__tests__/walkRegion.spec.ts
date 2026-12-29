import { describe, it, expect, beforeEach, vi } from 'vitest'
import { loadCityOptions, loadDistrictOptions } from '@/utils/walkRegion'

vi.mock('@/api/region', () => ({
  regionApi: { list: vi.fn() },
}))

import { regionApi } from '@/api/region'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('walkRegion', () => {
  it('loadCityOptions 省份 fan-out → 城市列表', async () => {
    vi.mocked(regionApi.list)
      .mockResolvedValueOnce([
        { code: '110000', name: '北京市' },
        { code: '440000', name: '广东省' },
      ])
      .mockResolvedValueOnce([{ code: '110100', name: '北京市' }])
      .mockResolvedValueOnce([{ code: '440300', name: '深圳市' }])

    const cities = await loadCityOptions()

    expect(regionApi.list).toHaveBeenCalledTimes(3)
    expect(cities).toEqual([
      { code: '110100', name: '北京市' },
      { code: '440300', name: '深圳市' },
    ])
  })

  it('loadDistrictOptions 按城市 code 取区县', async () => {
    vi.mocked(regionApi.list).mockResolvedValueOnce([{ code: '440305', name: '南山区' }])

    const districts = await loadDistrictOptions('440300')

    expect(regionApi.list).toHaveBeenCalledWith('440300')
    expect(districts).toEqual([{ code: '440305', name: '南山区' }])
  })
})
