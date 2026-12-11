import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())
describe('AI preset and rendered llms', () => {
  it('uses the real preset compile contract and keeps draft site llms private', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ compiled: true, dryRun: true, request: { blueprint: { site: { slug: 'help-center' }, entityTypes: [{ uid: 'article' }], pages: [{ slug: 'article', path: '/articles' }] } }, summary: { site: 'help-center', entities: 1 } }), { status: 200 }))
      .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
      .mockResolvedValueOnce(new Response('# Help Center\nPublished content only.', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const compiled = await fetch('/api/v1/ai/site-presets/compile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: 'help-center', preset: 'blog', dryRun: true }) })
    const draftLlms = await fetch('/render/help-center/llms.txt')
    const publishedLlms = await fetch('/render/published-site/llms.txt')
    expect(await compiled.json()).toMatchObject({ compiled: true, dryRun: true, request: { blueprint: { site: { slug: 'help-center' }, entityTypes: [{ uid: 'article' }], pages: [{ path: '/articles' }] } }, summary: { site: 'help-center', entities: 1 } })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ slug: 'help-center', preset: 'blog', dryRun: true })
    expect(draftLlms.status).toBe(404)
    expect(await publishedLlms.text()).toContain('Published content')
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/v1/ai/site-presets/compile', '/render/help-center/llms.txt', '/render/published-site/llms.txt'])
  })
})
