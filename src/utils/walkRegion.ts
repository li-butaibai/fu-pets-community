import { regionApi } from '@/api/region'
import type { RegionVO } from '@/api/types/region'

/**
 * 约遛表单只用「城市 + 区域」两级，而 region 字典是省/市/区三级：
 * 城市列表 = 各省（parentCode 为空）的子级 fan-out 汇总。
 */
export async function loadCityOptions(): Promise<RegionVO[]> {
  const provinces = await regionApi.list()
  const groups = await Promise.all(provinces.map((province) => regionApi.list(province.code)))
  return groups.flat()
}

/** 区域列表 = 选中城市的子级。 */
export async function loadDistrictOptions(cityCode: string): Promise<RegionVO[]> {
  if (!cityCode) return []
  return regionApi.list(cityCode)
}
