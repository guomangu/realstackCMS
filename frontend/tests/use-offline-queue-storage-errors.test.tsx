import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useOfflineQueue } from '../src/cms/hooks/use-offline-queue'

const storage = vi.hoisted(() => ({
  storageGet: vi.fn(async () => null as string | null),
  storageSet: vi.fn(async () => {}),
}))

vi.mock('@/services/storage-adapter', () => storage)

describe('useOfflineQueue storage errors', () => {
  afterEach(() => vi.clearAllMocks())

  it('ne confirme pas une mutation si sa persistance échoue', async () => {
    storage.storageSet.mockRejectedValueOnce(new Error('disk unavailable'))
    const { result } = renderHook(() => useOfflineQueue())

    await expect(result.current.enqueue({
      id: 'm1', method: 'POST', path: '/api/v1/x', body: {}, idempotencyKey: 'key-1',
    })).rejects.toThrow('disk unavailable')
    expect(result.current.pending).toBe(0)
  })
})
