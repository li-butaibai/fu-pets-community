import { describe, it, expect, beforeEach, vi } from 'vitest'
import { localCache } from '@/utils/storage'

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('sets and gets a value with JSON serialization', () => {
    localCache.set('test-key', { a: 1, b: 'x' })
    expect(localCache.get<{ a: number; b: string }>('test-key')).toEqual({ a: 1, b: 'x' })
  })

  it('isolates values under a namespace prefix', () => {
    localCache.set('key', 'value')
    expect(localStorage.getItem('key')).toBeNull()
    expect(localStorage.getItem('fu-pets-community:key')).toBeTruthy()
  })

  it('evicts expired values based on TTL', () => {
    vi.useFakeTimers()
    const now = Date.now()
    vi.setSystemTime(now)
    localCache.set('ttl-key', 'value', 1000)
    expect(localCache.get('ttl-key')).toBe('value')
    vi.setSystemTime(now + 1001)
    expect(localCache.get('ttl-key')).toBeNull()
    vi.useRealTimers()
  })

  it('returns null for a missing key', () => {
    expect(localCache.get('missing')).toBeNull()
  })
})
