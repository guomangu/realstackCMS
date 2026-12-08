import type { ApiKeyStore } from './apikey-store.js'
export interface QuotaResult { limitPerMin: number; used: number; remaining: number; resetsAt: number }
export function createApiKeyQuotaService(store: Pick<ApiKeyStore, 'recordUsage'>, now: () => number = Date.now) {
  const windows = new Map<string, { startedAt: number; used: number }>()
  return {
    async consume(input: { siteId: string; keyId: string; limitPerMin: number; amount?: number }): Promise<QuotaResult> {
      const { siteId, keyId, limitPerMin } = input, amount = Math.max(1, Math.floor(input.amount ?? 1))
      if (!siteId || !keyId || !Number.isInteger(limitPerMin) || limitPerMin < 1) throw new Error('Invalid quota scope')
      const key = `${siteId}:${keyId}`, time = now(), prior = windows.get(key)
      const current = !prior || time - prior.startedAt >= 60000 ? { startedAt: time, used: 0 } : prior
      current.used += amount; windows.set(key, current)
      await store.recordUsage(siteId, `api-key:${keyId}`, amount)
      return { limitPerMin, used: current.used, remaining: Math.max(0, limitPerMin - current.used), resetsAt: current.startedAt + 60000 }
    },
    exceeded(result: QuotaResult) { return result.used > result.limitPerMin },
    clear(siteId: string, keyId: string) { windows.delete(`${siteId}:${keyId}`) },
  }
}
