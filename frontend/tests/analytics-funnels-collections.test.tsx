import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }))

describe('analytics funnels, UTM attribution and saved collections', () => {
  it('collects an attributed conversion and reads funnel/UTM analytics', async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => json({ accepted: true }, 202))
      .mockImplementationOnce(() => json({ funnels: [{ name: 'signup', conversions: 1 }], campaigns: [{ utmCampaign: 'launch', conversions: 1 }] }))
    vi.stubGlobal('fetch', fetchMock)
    const event = { path: '/pricing', type: 'conversion', name: 'signup', utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'launch' }
    expect(await (await fetch('/api/v1/render/demo/collect', { method: 'POST', body: JSON.stringify(event) })).json()).toEqual({ accepted: true })
    const report = await fetch('/api/v1/admin/sites/demo/analytics/summary?range=7d')
    expect(await report.json()).toMatchObject({ funnels: [{ name: 'signup', conversions: 1 }], campaigns: [{ utmCampaign: 'launch' }] })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ utmSource: 'newsletter', utmCampaign: 'launch' })
  })
  it('creates and resolves a saved GraphQL collection', async () => {
    const saved = { id: 'query-1', name: 'Article collection', query: '{ articles { id } }', hash: 'sha256' }
    const fetchMock = vi.fn().mockImplementationOnce(() => json(saved, 201)).mockImplementationOnce(() => json({ data: { articles: [{ id: 'a1' }] } }))
    vi.stubGlobal('fetch', fetchMock)
    const create = await fetch('/api/v1/admin/sites/demo/persisted-queries', { method: 'POST', body: JSON.stringify({ name: saved.name, query: saved.query }) })
    expect(await create.json()).toMatchObject({ id: saved.id, name: saved.name })
    const result = await fetch('/api/v1/graphql/demo', { method: 'POST', body: JSON.stringify({ extensions: { persistedQuery: { sha256Hash: saved.hash } } }) })
    expect(await result.json()).toMatchObject({ data: { articles: [{ id: 'a1' }] } })
  })
})
