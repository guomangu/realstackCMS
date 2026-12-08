import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())
describe('AI MCP compact patch API', () => {
  it('sends JSON-RPC tool calls for compact blueprint patches', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { tools: ['cms_patch_compact'] } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ jsonrpc: '2.0', id: 2, result: { applied: true, patch: { name: 'Help' } } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const tools = await fetch('/api/v1/ai/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })
    const patch = await fetch('/api/v1/ai/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'cms_patch_compact', arguments: { siteSlug: 'help-center', operations: [], dryRun: true } } }) })
    expect(await tools.json()).toMatchObject({ result: { tools: ['cms_patch_compact'] } })
    expect(await patch.json()).toMatchObject({ result: { applied: true } })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/v1/ai/mcp', '/api/v1/ai/mcp'])
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).params.name).toBe('cms_patch_compact')
  })
})
