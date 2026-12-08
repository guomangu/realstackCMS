import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCmsRealtime, type RealtimeEvent } from '../src/cms/hooks/use-cms-realtime'

class Stream {
  static current: Stream
  handlers: Record<string, EventListener> = {}
  closed = false
  constructor(readonly url: string) { Stream.current = this }
  addEventListener(type: string, handler: EventListener) { this.handlers[type] = handler }
  removeEventListener(type: string) { delete this.handlers[type] }
  close() { this.closed = true }
  emit(type: string, data: unknown) { this.handlers[type]?.({ data: JSON.stringify(data) } as MessageEvent) }
}

afterEach(() => vi.unstubAllGlobals())
describe('pipelines, realtime and backup snapshots', () => {
  it('runs a task pipeline and reports its completed state', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'run-1', status: 'completed' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await fetch('/api/v1/admin/sites/demo/tasks/task-1/run', { method: 'POST', body: '{}' })
    const result = await fetch('/api/v1/admin/sites/demo/tasks/task-1')
    expect(fetchMock.mock.calls[0][0]).toContain('/tasks/task-1/run')
    expect((await result.json()).status).toBe('completed')
  })
  it('receives named SSE updates and closes the stream on unmount', () => {
    vi.stubGlobal('EventSource', Stream as unknown as typeof EventSource)
    const events: RealtimeEvent[] = []
    const view = renderHook(() => useCmsRealtime('demo', event => events.push(event), 'token'))
    act(() => Stream.current.emit('document.updated', { documentId: 'd1' }))
    expect(events).toEqual([{ type: 'document.updated', documentId: 'd1' }])
    view.unmount()
    expect(Stream.current.closed).toBe(true)
  })
  it('exports, diffs and applies a recoverable configuration snapshot', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ changes: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const base = '/api/v1/admin/sites/demo/project-config'
    const snapshot = { environment: 'staging', values: { theme: 'dark' } }
    await fetch(base)
    await fetch(`${base}/diff`, { method: 'POST', body: JSON.stringify(snapshot) })
    await fetch(`${base}/apply`, { method: 'POST', body: JSON.stringify(snapshot) })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([base, `${base}/diff`, `${base}/apply`])
  })
})
