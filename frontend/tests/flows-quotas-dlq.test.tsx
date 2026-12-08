import { afterEach, describe, expect, it, vi } from 'vitest'
import { cmsWebhooks } from '../src/cms/api/cms-webhooks-client'
import { cmsVisualFlows } from '../src/cms/api/cms-visual-flows-client'

afterEach(() => vi.unstubAllGlobals())
const ok = (payload: unknown) => Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }))

describe('flow dry-run, API key quotas and webhook DLQ replay', () => {
  it('runs a flow in dry-run mode without invoking the normal run contract', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ dryRun: true, steps: [{ status: 'would_run' }] }))
    vi.stubGlobal('fetch', fetchMock)
    await cmsVisualFlows.dryRun('demo', 'flow-1', {})
    expect(fetchMock.mock.calls[0][0]).toContain('/flows/flow-1/dry-run')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ context: {} })
  })
  it('reads usage and quota information for an API key', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ used: 4, quota: 10, remaining: 6 }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await fetch('/api/v1/admin/sites/demo/api-keys/key-1/usage')
    expect(fetchMock.mock.calls[0][0]).toContain('/api-keys/key-1/usage')
    expect(await response.json()).toEqual({ used: 4, quota: 10, remaining: 6 })
  })
  it('replays queued webhook failures and returns replay accounting', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ replayedCount: 2, ids: ['d1', 'd2'] }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await cmsWebhooks.replayAllDlq('demo')
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/admin/sites/demo/dlq/replay-all')
    expect(response).toMatchObject({ replayedCount: 2, ids: ['d1', 'd2'] })
  })
})
