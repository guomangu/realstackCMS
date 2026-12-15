import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ACTOR, createApp, setup } from './cms-releases.support.js'

describe('Production public rendering', () => {
  it('refuses draft and archived sites before rendering, redirects or cache', async () => {
    const { stores, site, renderBase } = await setup()
    const app = createApp({ render: renderBase, ssr: renderBase })
    assert.equal((await app.request('/s/demo/article/a')).status, 200)
    for (const status of ['draft', 'archived'] as const) {
      await stores.sites.update(site.id, { status })
      for (const path of ['/s/demo/article/a', '/api/v1/render/demo/resolve?path=/article/a',
        '/api/v1/render/demo/sitemap.xml', '/api/v1/render/demo/search?q=Version', '/api/v1/render/demo/feed.json']) {
        assert.equal((await app.request(path)).status, 404, status + ' ' + path)
      }
      assert.equal((await app.request('/api/v1/render/demo/views/list/execute', { method: 'POST' })).status, 404)
    }
  })

  it('requires a configured preview token and rejects releases from another site', async () => {
    const { stores, site, releases, docStore, docA, renderBase, schemaService, service } = await setup()
    const release = await releases.create(site.id, { name: 'Preview', createdBy: 'qa' })
    const { snapshotOfDoc } = await import('../src/cms/releases/release-service.js')
    await releases.addItem(release.id, { docRowId: docA.id, entityUid: 'article', snapshot: await snapshotOfDoc(docStore, docA.id) })
    const url = '/api/v1/render/demo/resolve?path=/article/a&releaseId=' + release.id
    const unconfigured = createApp({ render: renderBase })
    assert.equal((await unconfigured.request(url, { headers: { 'x-preview-token': 'anything' } })).status, 401)
    const app = createApp({ render: { ...renderBase, previewToken: 'tok' } })
    assert.equal((await app.request(url)).status, 401)
    const authorized = await app.request(url, { headers: { 'x-preview-token': 'tok' } })
    assert.equal(authorized.status, 200)
    assert.equal(authorized.headers.get('cache-control'), 'no-store')
    const other = await stores.sites.create({ slug: 'other', name: 'Other', status: 'published' })
    await schemaService.createEntity(other.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
      { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
    ])
    await renderBase.pages.upsert(other.id, null, { slug: 'article', path: '/article/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published', locale: 'fr' })
    await service.documents(other.id, 'article').create({ data: { titre: 'Other' }, status: 'published', slug: 'a' }, ACTOR)
    assert.equal((await app.request(url.replace('/demo/', '/other/'), { headers: { 'x-preview-token': 'tok' } })).status, 404)
  })

  it('forces public view results to published documents even when the view requests drafts', async () => {
    const { site, renderBase, service } = await setup()
    const docs = service.documents(site.id, 'article')
    await docs.create({ data: { titre: 'Public marker' }, status: 'published', slug: 'public' }, ACTOR)
    await docs.create({ data: { titre: 'Private marker' }, status: 'draft', slug: 'private' }, ACTOR)
    await renderBase.views.upsert(site.id, { uid: 'list', name: 'List', entityUid: 'article', cardTemplateUid: 'card', queryConfig: { status: 'draft' } })
    const app = createApp({ render: renderBase })
    const response = await app.request('/api/v1/render/demo/views/list/execute', { method: 'POST' })
    assert.equal(response.status, 200)
    const body = await response.text()
    assert.ok(body.includes('Public marker'))
    assert.ok(!body.includes('Private marker'))
  })

  it('rejects the development preview secret in production', async () => {
    const { renderBase } = await setup()
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      const app = createApp({ render: { ...renderBase, previewToken: 'dev-preview' } })
      const response = await app.request('/api/v1/render/demo/resolve?path=/article/a&releaseId=any', {
        headers: { 'x-preview-token': 'dev-preview' },
      })
      assert.equal(response.status, 401)
    } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous }
  })
})
