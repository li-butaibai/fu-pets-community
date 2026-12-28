import type { AgeUnit, Gender, PetPayload, PetVO, Species } from '@/api/types/social'

/** 宠物表单状态（必填字段可为空，供校验判定）。 */
export interface PetFormState {
  species: Species | ''
  nickname: string
  avatarUrl: string
  breed: string
  ageValue: number | null
  ageUnit: AgeUnit | ''
  gender: Gender | ''
  intro: string
}

export const PET_REQUIRED_MESSAGE = '请补充种类/昵称/头像'
export const PET_LENGTH_MESSAGE = '字数超出限制'
export const PET_NICKNAME_MAX = 20
export const PET_INTRO_MAX = 200

/**
 * 校验宠物表单。规则以服务端为准（AC2/AC3），这里只做用户侧提示：
 * 必填缺失与长度超限文案与后端错误码 message 一致。
 */
export function validatePetForm(state: PetFormState): string | null {
  if (!state.species || !state.nickname.trim() || !state.avatarUrl) {
    return PET_REQUIRED_MESSAGE
  }
  if (state.nickname.trim().length > PET_NICKNAME_MAX) {
    return PET_LENGTH_MESSAGE
  }
  if (state.intro.trim().length > PET_INTRO_MAX) {
    return PET_LENGTH_MESSAGE
  }
  return null
}

/** 把表单状态转成后端 PetPayload；空白可选字段剔除，昵称/简介 trim。 */
export function toPetPayload(state: PetFormState): PetPayload {
  return {
    species: state.species as Species,
    nickname: state.nickname.trim(),
    avatarUrl: state.avatarUrl,
    breed: state.breed.trim() || undefined,
    gender: (state.gender || undefined) as Gender | undefined,
    ageValue: state.ageValue ?? undefined,
    ageUnit: (state.ageUnit || undefined) as AgeUnit | undefined,
    intro: state.intro.trim() || undefined,
  }
}

/** 宠物档案可编辑字段之外的、需原样保留的字段（后端 PUT 为全量替换）。 */
export function pickPreservedFields(pet: PetVO): Partial<PetPayload> {
  return {
    album: pet.album,
    hobbies: pet.hobbies,
    neuterVaccine: pet.neuterVaccine,
    weight: pet.weight,
    adoption: pet.adoption,
    city: pet.city,
    followRequiresApproval: pet.followRequiresApproval,
  }
}
