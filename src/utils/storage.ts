interface StorageEnvelope<T> {
  value: T
  expiresAt: number | null
}

const PREFIX = 'fu-pets-community:'

function createStorage(storage: Storage) {
  function normalizeKey(key: string): string {
    return key.startsWith(PREFIX) ? key : PREFIX + key
  }

  function set<T>(key: string, value: T, ttl?: number): void {
    const expiresAt = ttl ? Date.now() + ttl : null
    const envelope: StorageEnvelope<T> = { value, expiresAt }
    try {
      storage.setItem(normalizeKey(key), JSON.stringify(envelope))
    } catch {
      // Ignore quota exceeded / serialization failures gracefully.
    }
  }

  function get<T>(key: string): T | null {
    const raw = storage.getItem(normalizeKey(key))
    if (raw === null) return null
    try {
      const envelope = JSON.parse(raw) as StorageEnvelope<T>
      if (envelope.expiresAt !== null && envelope.expiresAt <= Date.now()) {
        storage.removeItem(normalizeKey(key))
        return null
      }
      return envelope.value
    } catch {
      storage.removeItem(normalizeKey(key))
      return null
    }
  }

  function remove(key: string): void {
    storage.removeItem(normalizeKey(key))
  }

  function clear(): void {
    const keys: string[] = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (key && key.startsWith(PREFIX)) keys.push(key)
    }
    keys.forEach((key) => storage.removeItem(key))
  }

  return { set, get, remove, clear }
}

export const localCache = createStorage(window.localStorage)
export const sessionCache = createStorage(window.sessionStorage)
