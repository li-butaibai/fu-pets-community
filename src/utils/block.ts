import type { BlockPayload } from '@/api/types/social'

/**
 * 拉黑 payload 构造。后端不变量：宠物级必须带 targetPetId，账号级必须带 targetAccountId。
 * 档案响应不含归属账号 id，账号级在缺 targetAccountId 时不可构造，返回 null 由调用方置灰。
 */
export function petLevelBlockPayload(targetPetId: number): BlockPayload {
  return { level: 'PET', targetPetId }
}

export function accountLevelBlockPayload(targetAccountId?: number): BlockPayload | null {
  return targetAccountId == null ? null : { level: 'ACCOUNT', targetAccountId }
}
