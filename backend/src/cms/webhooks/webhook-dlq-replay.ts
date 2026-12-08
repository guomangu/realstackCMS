import type { DlqEntry, DlqStore } from './dlq-store.js'
export interface DlqReplayDeps {
  store: DlqStore
  deliver(entry: DlqEntry): Promise<void>
  audit?(entry: { siteId: string | null; dlqId: string; refId: string; attempt: number; status: 'replayed' | 'failed'; error?: string }): Promise<void>
}
export async function replayDlqEntry(deps: DlqReplayDeps, input: { siteId: string; id: string }) {
  const entry = await deps.store.get(input.id)
  if (!entry || entry.siteId !== input.siteId) throw new Error('DLQ entry not found')
  if (entry.status !== 'failed') throw new Error('Only failed DLQ entries can be replayed')
  const attempt = entry.attempts + 1
  try {
    await deps.deliver(entry)
    await deps.store.markReplayed(entry.id)
    await deps.audit?.({ siteId: entry.siteId, dlqId: entry.id, refId: entry.refId, attempt, status: 'replayed' })
    return { replayed: true, attempt }
  } catch (error) {
    const message = String(error).slice(0, 1000)
    await deps.store.record({ siteId: entry.siteId, kind: entry.kind, refId: entry.refId, eventType: entry.eventType, payload: entry.payload, attempts: attempt, lastError: message })
    await deps.audit?.({ siteId: entry.siteId, dlqId: entry.id, refId: entry.refId, attempt, status: 'failed', error: message })
    return { replayed: false, attempt, error: message }
  }
}
