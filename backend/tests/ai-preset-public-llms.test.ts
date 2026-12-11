import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, BOOTSTRAP } from './cms-ai-blueprint.support.js'

test('preset compilation and MCP tool stay compact', async () => {
  const { app } = await setup(), headers = { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' }
  const compiled = await app.request('/api/v1/ai/site-presets/compile', { method: 'POST', headers, body: JSON.stringify({ name: 'Tiny', slug: 'tiny', preset: 'blog', dryRun: true }) })
  assert.equal(compiled.status, 200)
  const body = await compiled.json() as any
  assert.equal(body.dryRun, true)
  assert.equal(body.request.blueprint.site.slug, 'tiny')
  assert.ok(body.request.blueprint.entityTypes.length > 0)
  assert.equal(body.request.blueprint.entityTypes[0].uid, 'article')
  assert.equal(body.request.blueprint.seedDocuments.length, 3)
  const mcp = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'cms_preset_compile', arguments: { preset: 'blog', slug: 'tiny', name: 'Tiny' } } }) })
  assert.equal(mcp.status, 200)
  const rpc = await mcp.json() as any
  assert.equal(JSON.parse(rpc.result.content[0].text).request.blueprint.entityTypes[0].uid, 'article')
})

test('public llms and manifest agree on published localized pages and schema', async () => {
  const { app, stores, pres } = await setup()
  await stores.sites.create({ slug: 'public-site', name: 'Public Site', status: 'published', defaultLocale: 'fr', locales: ['fr', 'en'] } as any)
  const site = await stores.sites.findBySlug('public-site')
  assert.ok(site)
  await pres.pages.upsert(site!.id, null, { slug: 'guide-fr', path: '/guide', title: 'Guide français', locale: 'fr', status: 'published' })
  await pres.pages.upsert(site!.id, null, { slug: 'guide-en', path: '/guide', title: 'English guide', locale: 'en', status: 'published' })
  await pres.pages.upsert(site!.id, null, { slug: 'guide-es', path: '/guide', title: 'Guía española', locale: 'es', status: 'published' })
  await pres.pages.upsert(site!.id, null, { slug: 'draft', path: '/draft', title: 'Draft Secret', locale: 'fr', status: 'draft' })
  await stores.entities.create(site!.id, {
    uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles', pathPattern: '/articles/:slug',
  }, [
    { name: 'title', label: 'Title', fieldType: 'string' },
    { name: 'internalNotes', label: 'Internal notes', fieldType: 'text', private: true },
  ])
  await stores.entities.create(site!.id, {
    uid: 'private-entity', displayName: 'Private entity', singularName: 'private entity', pluralName: 'private entities', config: { private: true }, pathPattern: '/private/:slug',
  }, [])
  await stores.entities.create(site!.id, {
    uid: 'hidden-entity', displayName: 'Hidden entity', singularName: 'hidden entity', pluralName: 'hidden entities', config: { public: false }, pathPattern: '/hidden/:slug',
  }, [])
  const [textResponse, manifestResponse] = await Promise.all([
    app.request('/api/v1/render/public-site/llms.txt'),
    app.request('/api/v1/render/public-site/ai-manifest.json'),
  ])
  const text = await textResponse.text(), manifest = await manifestResponse.json() as any
  assert.equal(textResponse.status, 200)
  assert.equal(manifestResponse.status, 200)
  assert.equal(manifest.site.defaultLocale, 'fr')
  const expectedPages = [
    { path: '/guide', title: 'English guide', locale: 'en' },
    { path: '/guide', title: 'Guide français', locale: 'fr' },
  ]
  const byPage = (a: { path: string; title: string; locale: string }, b: { path: string; title: string; locale: string }) => `${a.path}:${a.locale}:${a.title}`.localeCompare(`${b.path}:${b.locale}:${b.title}`)
  const manifestPages = manifest.pages.map(({ path, title, locale }: { path: string; title: string; locale: string }) => ({ path, title, locale }))
  assert.deepEqual(manifestPages.sort(byPage), expectedPages.sort(byPage))
  const pageSection = text.split('## Public pages\n')[1]?.split('\n\n## Public entities')[0]
  assert.ok(pageSection)
  const textPages = pageSection.split('\n').filter(Boolean).map((line) => {
    const match = line.match(/^- (.+) — (.+) \(([^)]+)\)$/)
    assert.ok(match, `Unexpected llms.txt page line: ${line}`)
    return { path: match[1], title: match[2], locale: match[3] }
  })
  assert.deepEqual(textPages.sort(byPage), expectedPages.sort(byPage))
  assert.deepEqual(manifest.entities.map((entity: any) => ({ uid: entity.uid, path: entity.path, fields: entity.fields.map((field: any) => field.name) })), [
    { uid: 'article', path: '/articles/:slug', fields: ['title'] },
  ])
  assert.match(text, /^- article: title:string$/m)
  assert.doesNotMatch(text, /Draft Secret|Guía española|internalNotes|private-entity|hidden-entity/)
  assert.doesNotMatch(JSON.stringify(manifest), /Draft Secret|Guía española|internalNotes|private-entity|hidden-entity/)
  const textRoutes = text.split('## Routes\n')[1]?.split('\n').filter(Boolean).sort()
  const manifestRoutes = manifest.routes.map((route: any) => `- ${route.path} (${route.kind})`).sort()
  assert.deepEqual(textRoutes, manifestRoutes)
  await stores.sites.create({ slug: 'unpublished', name: 'Unpublished', status: 'draft' } as any)
  assert.equal((await app.request('/api/v1/render/unpublished/llms.txt')).status, 404)
  assert.equal((await app.request('/api/v1/render/unpublished/ai-manifest.json')).status, 404)
})
