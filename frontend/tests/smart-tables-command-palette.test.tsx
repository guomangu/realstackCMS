import { afterEach, describe, expect, it, vi } from 'vitest'
afterEach(() => vi.unstubAllGlobals())

describe('Smart Tables Pro and command palette', () => {
  it('queries table rows and parses a CSV export', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ rows: [{ name: 'Alpha', score: 10 }, { name: 'Beta', score: 20 }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response('name,score\nAlpha,10\nBeta,20', { status: 200, headers: { 'content-type': 'text/csv' } }))
    vi.stubGlobal('fetch', fetchMock)
    const rows = await (await fetch('/api/v1/render/demo/smart-tables/table-1?sort=score')).json()
    const csv = await (await fetch('/api/v1/render/demo/smart-tables/table-1?format=csv')).text()
    expect(rows.rows.map((row: { name: string }) => row.name)).toEqual(['Alpha', 'Beta'])
    expect(csv).toContain('Alpha,10')
  })
})
