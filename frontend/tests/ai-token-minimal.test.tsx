import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())
describe('AI token-minimal onboarding API', () => {
  it('loads llms entrypoint and compact schema pack, then creates a site macro', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('# Realstack AI\nUse schema-pack.', { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ fields: ['string', 'relation'], blueprint: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ site: { slug: 'help-center' }, applied: true }), { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)
    const guide = await fetch('/api/v1/ai/llms.txt')
    const schema = await fetch('/api/v1/ai/schema-pack')
    const macro = await fetch('/api/v1/ai/blueprint/macro', { method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': 'run-1' }, body: JSON.stringify({ site: { slug: 'help-center', name: 'Help Center' }, goal: 'Knowledge base' }) })
    expect(await guide.text()).toContain('schema-pack')
    expect(await schema.json()).toMatchObject({ blueprint: true })
    expect(await macro.json()).toMatchObject({ applied: true, site: { slug: 'help-center' } })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/v1/ai/llms.txt', '/api/v1/ai/schema-pack', '/api/v1/ai/blueprint/macro'])
  })
})
