import { describe, it, expect } from 'vitest'
import { SPECIES_EMOJI, SPECIES_LABEL, SPECIES_ORDER } from '@/constants/social'

describe('social 种类常量（10 类）', () => {
  it('SPECIES_ORDER 覆盖 10 类且不含 OTHER', () => {
    expect(SPECIES_ORDER).toEqual([
      'DOG',
      'CAT',
      'BIRD',
      'FISH',
      'RABBIT',
      'RODENT',
      'TURTLE',
      'REPTILE',
      'AMPHIBIAN',
      'EXOTIC',
    ])
    expect(SPECIES_ORDER as readonly string[]).not.toContain('OTHER')
  })

  it('SPECIES_LABEL / SPECIES_EMOJI 覆盖 10 类文案与表情', () => {
    expect(SPECIES_LABEL.DOG).toBe('犬')
    expect(SPECIES_LABEL.CAT).toBe('猫')
    expect(SPECIES_LABEL.BIRD).toBe('鸟')
    expect(SPECIES_LABEL.RODENT).toBe('鼠类')
    expect(SPECIES_LABEL.REPTILE).toBe('爬宠')
    expect(SPECIES_LABEL.EXOTIC).toBe('异宠')

    expect(SPECIES_EMOJI.DOG).toBe('🐶')
    expect(SPECIES_EMOJI.CAT).toBe('🐱')
    expect(SPECIES_EMOJI.BIRD).toBe('🦜')
    expect(SPECIES_EMOJI.FISH).toBe('🐠')
    expect(SPECIES_EMOJI.RABBIT).toBe('🐰')
    expect(SPECIES_EMOJI.RODENT).toBe('🐹')
    expect(SPECIES_EMOJI.TURTLE).toBe('🐢')
    expect(SPECIES_EMOJI.REPTILE).toBe('🦎')
    expect(SPECIES_EMOJI.AMPHIBIAN).toBe('🐸')
    expect(SPECIES_EMOJI.EXOTIC).toBe('🦔')

    for (const species of SPECIES_ORDER) {
      expect(SPECIES_LABEL[species]).toBeTruthy()
      expect(SPECIES_EMOJI[species]).toBeTruthy()
    }

    // OTHER 已从类型移除，Record 不再持有该键
    expect('OTHER' in SPECIES_LABEL).toBe(false)
    expect('OTHER' in SPECIES_EMOJI).toBe(false)
  })
})
