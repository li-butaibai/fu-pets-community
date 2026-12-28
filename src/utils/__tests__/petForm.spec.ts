import { describe, it, expect } from 'vitest'
import {
  validatePetForm,
  toPetPayload,
  PET_REQUIRED_MESSAGE,
  PET_LENGTH_MESSAGE,
  type PetFormState,
} from '@/utils/petForm'

function form(overrides: Partial<PetFormState> = {}): PetFormState {
  return {
    species: 'DOG',
    nickname: '旺财',
    avatarUrl: '/uploads/202612/a.png',
    breed: '柯基',
    ageValue: 2,
    ageUnit: 'YEAR',
    gender: 'MALE',
    intro: '爱跑爱闹',
    ...overrides,
  }
}

describe('validatePetForm', () => {
  it('合法表单返回 null', () => {
    expect(validatePetForm(form())).toBeNull()
  })

  it('缺种类返回「请补充种类/昵称/头像」', () => {
    expect(validatePetForm(form({ species: '' }))).toBe(PET_REQUIRED_MESSAGE)
  })

  it('缺昵称（含纯空白）返回「请补充种类/昵称/头像」', () => {
    expect(validatePetForm(form({ nickname: '' }))).toBe(PET_REQUIRED_MESSAGE)
    expect(validatePetForm(form({ nickname: '   ' }))).toBe(PET_REQUIRED_MESSAGE)
  })

  it('缺头像返回「请补充种类/昵称/头像」', () => {
    expect(validatePetForm(form({ avatarUrl: '' }))).toBe(PET_REQUIRED_MESSAGE)
  })

  it('昵称超过 20 字返回「字数超出限制」', () => {
    expect(validatePetForm(form({ nickname: '字'.repeat(21) }))).toBe(PET_LENGTH_MESSAGE)
  })

  it('简介超过 200 字返回「字数超出限制」', () => {
    expect(validatePetForm(form({ intro: '字'.repeat(201) }))).toBe(PET_LENGTH_MESSAGE)
  })
})

describe('toPetPayload', () => {
  it('保留必填与已填可选字段', () => {
    const payload = toPetPayload(form())
    expect(payload.species).toBe('DOG')
    expect(payload.nickname).toBe('旺财')
    expect(payload.avatarUrl).toBe('/uploads/202612/a.png')
    expect(payload.breed).toBe('柯基')
    expect(payload.gender).toBe('MALE')
    expect(payload.ageValue).toBe(2)
    expect(payload.ageUnit).toBe('YEAR')
  })

  it('空白可选字段被剔除', () => {
    const payload = toPetPayload(
      form({ breed: '  ', intro: '', gender: '', ageValue: null, ageUnit: '' }),
    )
    expect(payload.breed).toBeUndefined()
    expect(payload.intro).toBeUndefined()
    expect(payload.gender).toBeUndefined()
    expect(payload.ageValue).toBeUndefined()
    expect(payload.ageUnit).toBeUndefined()
  })

  it('昵称与简介 trim 后提交', () => {
    const payload = toPetPayload(form({ nickname: ' 旺财 ', intro: ' 爱跑 ' }))
    expect(payload.nickname).toBe('旺财')
    expect(payload.intro).toBe('爱跑')
  })
})
