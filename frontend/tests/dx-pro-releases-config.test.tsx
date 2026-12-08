import { afterEach, describe, expect, it, vi } from 'vitest'
import { cmsAdmin } from '../src/cms/api/cms-admin-client'
import { formatRsSource, parseRsSource, studioEditPath } from '../src/cms/renderer/visual-edit'

const response = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })
afterEach(() => vi.unstubAllGlobals())

describe('Studio DX, releases and project configuration', () => {
  it('resolves visual click-to-edit source markers into Studio editor links', () => {
    const source = { entityUid: 'article', docId: 'd1', field: 'title', locale: 'fr' }
    const marker = formatRsSource(source)
    expect(parseRsSource(marker)).toEqual(source)
    expect(studioEditPath('demo', source)).toBe('/studio/demo/content/article?doc=d1&field=title&locale=fr')
  })

  it('loads content releases and adds a document to a release', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ items: [], id: 'release-1' }))
    vi.stubGlobal('fetch', fetchMock)
    await cmsAdmin.listReleases('demo')
    await cmsAdmin.addReleaseItem('demo', 'release-1', { entityUid: 'article', docId: 'd1' })
    await cmsAdmin.publishRelease('demo', 'release-1')
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/admin/sites/demo/releases')
    expect(fetchMock.mock.calls[1][1].method).toBe('POST')
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ entityUid: 'article', docId: 'd1' })
    expect(fetchMock.mock.calls[2][0]).toContain('/api/v1/admin/sites/demo/releases/release-1/publish')
    expect(fetchMock.mock.calls[2][1].method).toBe('POST')
  })

  it('sends project-config snapshot, diff and sync API requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ items: [], changes: [{ key: 'theme', from: 'light', to: 'dark' }] }))
    vi.stubGlobal('fetch', fetchMock)
    const root = '/api/v1/admin/sites/demo/project-config'
    const snapshot = { environment: 'staging', values: { theme: 'dark' } }
    await fetch(`${root}/snapshot`, { method: 'POST', body: JSON.stringify(snapshot) })
    await fetch(`${root}/diff`, { method: 'POST', body: JSON.stringify(snapshot) })
    await fetch(`${root}/sync`, { method: 'POST', body: JSON.stringify(snapshot) })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([`${root}/snapshot`, `${root}/diff`, `${root}/sync`])
    expect(fetchMock.mock.calls.every(([, init]) => init.method === 'POST')).toBe(true)
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual(snapshot)
  })
})
