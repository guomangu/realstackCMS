import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cacheGet, cacheInvalidate, cacheSet } from '../src/services/local-cache'

const nativeState = vi.hoisted(() => {
  const values = new Map<string, string>()
  return {
    platform: { OS: 'ios' as 'ios' | 'web' },
    values,
    getItem: vi.fn(async (key: string) => values.get(key) ?? null),
    getAllKeys: vi.fn(async () => Array.from(values.keys())),
    getAllKeys: vi.fn(async () => [...values.keys()]),
    setItem: vi.fn(async (key: string, value: string) => { values.set(key, value) }),
    removeItem: vi.fn(async (key: string) => { values.delete(key) }),
  }
})

vi.mock('react-native', () => ({ Platform: nativeState.platform }))
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: nativeState.getItem,
    getAllKeys: nativeState.getAllKeys,
    getAllKeys: nativeState.getAllKeys,
    setItem: nativeState.setItem,
    removeItem: nativeState.removeItem,
  },
}))

async function loadStorage() {
  return import('../src/services/storage-adapter')
}

describe('storage-adapter', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => {
    nativeState.values.clear()
    nativeState.platform.OS = 'ios'
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('lit, écrit et supprime les valeurs natives', async () => {
    const storage = await loadStorage()
    await storage.storageSet('offline', 'queued')
    expect(await storage.storageGet('offline')).toBe('queued')
    await storage.storageRemove('offline')
    expect(await storage.storageGet('offline')).toBeNull()
    expect(nativeState.removeItem).toHaveBeenCalledWith('offline')
  })

  it('retrouve la file native après recréation du module', async () => {
    const first = await loadStorage()
    await first.storageSet('cms:offline-queue', '[{"id":"m1"}]')
    vi.resetModules()
    const restarted = await loadStorage()
    expect(await restarted.storageGet('cms:offline-queue')).toBe('[{"id":"m1"}]')
  })

  it('invalide le cache privé natif à la déconnexion', async () => {
    const { cacheGet, cacheInvalidate, cacheSet } = await import('../src/services/local-cache')
    await cacheSet('auth:private', { email: 'admin@example.test' })
    await cacheInvalidate('')
    expect(await cacheGet('auth:private')).toBeNull()
    expect(nativeState.values.has('cms:cache:auth:private')).toBe(false)
  })

  it('liste les clés natives et invalide le cache persistant par préfixe', async () => {
    await cacheSet('p5-site:1', { value: 1 })
    await cacheSet('p5-doc:1', { value: 2 })
    expect(await (await loadStorage()).storageGetAllKeys()).toContain('cms:cache:p5-site:1')
    await cacheInvalidate('p5-site:')
    expect(await cacheGet('p5-site:1')).toBeNull()
    expect(await cacheGet('p5-doc:1')).toEqual({ value: 2 })
  })

  it('conserve localStorage sur le Web sans appeler le stockage natif', async () => {
    nativeState.platform.OS = 'web'
    const storage = await loadStorage()
    await storage.storageSet('cache', 'value')
    expect(await storage.storageGet('cache')).toBe('value')
    expect(nativeState.setItem).not.toHaveBeenCalled()
  })

  it('propage les erreurs du stockage natif', async () => {
    const storage = await loadStorage()
    nativeState.getItem.mockRejectedValueOnce(new Error('disk unavailable'))
    nativeState.setItem.mockRejectedValueOnce(new Error('disk unavailable'))
    nativeState.removeItem.mockRejectedValueOnce(new Error('disk unavailable'))
    await expect(storage.storageGet('offline')).rejects.toThrow('disk unavailable')
    await expect(storage.storageSet('offline', 'queued')).rejects.toThrow('disk unavailable')
    await expect(storage.storageRemove('offline')).rejects.toThrow('disk unavailable')
  })
})
