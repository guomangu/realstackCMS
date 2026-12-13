import assert from 'node:assert/strict'
import test from 'node:test'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import { generateToken } from '../src/cms/auth/token-service.js'
import { createAdminSchemaRouter } from '../src/routes/cms-admin-schema.js'
import { createCmsMediaRouter } from '../src/routes/cms-media.js'
import { createCmsDocumentsRouter } from '../src/routes/cms-documents.js'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'
import { setup } from './cms-ai-blueprint.support.js'

test('site-limited API tokens enforce tenant IDs on schema, media, and document routes', async () => {
  const { stores, ai, service, schemaService, registry } = await setup()
  const allowed = await stores.sites.create({ slug: 'scope-a', name: 'Allowed' }), denied = await stores.sites.create({ slug: 'scope-b', name: 'Denied' })
  for (const site of [allowed, denied]) await stores.entities.create(site.id, { uid: 'article', displayName: 'Article', singularName: 'Article', pluralName: 'Articles' }, [{ name: 'title', label: 'Title', fieldType: 'string' }])
  const token = generateToken()
  await ai.tokens.create({ name: 'api-agent', scopes: ['schema:read', 'media:read', 'media:write', 'content:read', 'content:write', 'content:publish'], allowedSiteIds: [allowed.id] }, token.prefix, token.hash)
  const authorizer = createTokenAuthorizer({ tokens: ai.tokens, sites: stores.sites }), headers = { authorization: `Bearer ${token.plaintext}` }
  const schema = createAdminSchemaRouter({ sites: stores.sites, service: schemaService, authorizer })
  const mediaStore = createMemoryMediaStore(), media = createCmsMediaRouter({ sites: stores.sites, media: mediaStore, storage: { put: async () => {}, get: async () => Buffer.from('') } as any, authorizer })
  const documents = createCmsDocumentsRouter({ sites: stores.sites, service, registry, authorizer })
  const handleError = (error: unknown, c: any) => c.json({ code: (error as any).code }, (error as any).status ?? 500)
  for (const router of [schema, media, documents]) router.onError(handleError)
  const call = (router: typeof schema, path: string, method = 'GET', body?: BodyInit) => router.request(path, { method, headers, body })
  assert.equal((await call(schema, `/api/v1/admin/sites/${allowed.slug}/entity-types`)).status, 200)
  assert.equal((await call(schema, `/api/v1/admin/sites/${denied.slug}/entity-types`)).status, 403)
  assert.equal((await call(media, `/api/v1/cms/${allowed.slug}/media`)).status, 200)
  assert.equal((await call(media, `/api/v1/cms/${denied.slug}/media`)).status, 403)
  const form = new FormData(); form.append('file', new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), 'ok.png')
  const uploaded = await call(media, `/api/v1/cms/${allowed.slug}/media`, 'POST', form)
  assert.equal(uploaded.status, 201)
  const mediaId = (await uploaded.json() as any).id
  assert.equal((await call(media, `/api/v1/cms/${allowed.slug}/media/${mediaId}`)).status, 200)
  assert.equal((await call(media, `/api/v1/cms/${denied.slug}/media/${mediaId}`)).status, 403)
  assert.equal((await call(media, `/api/v1/cms/${denied.slug}/media`, 'POST', form)).status, 403)
  assert.equal(mediaStore.records.size, 1)
  const created = await call(documents, `/api/v1/cms/${allowed.slug}/article`, 'POST', JSON.stringify({ data: { title: 'Scoped' } }))
  assert.equal(created.status, 201)
  assert.equal((await call(documents, `/api/v1/cms/${denied.slug}/article`, 'POST', JSON.stringify({ data: { title: 'Denied' } }))).status, 403)
  assert.equal((await service.documents(denied.id, 'article').findMany({ status: 'all' })).total, 0)
  const id = (await created.json() as any).id
  assert.equal((await call(documents, `/api/v1/cms/${allowed.slug}/article?status=all`)).status, 200)
  assert.equal((await call(documents, `/api/v1/cms/${allowed.slug}/article`)).status, 200)
  assert.equal((await call(documents, `/api/v1/cms/${denied.slug}/article?status=all`)).status, 403)
  assert.equal((await call(documents, `/api/v1/cms/${denied.slug}/article`)).status, 403)
  assert.equal((await documents.request(`/api/v1/cms/${denied.slug}/article`)).status, 200)
  assert.equal((await call(documents, `/api/v1/cms/${allowed.slug}/article/${id}/publish`, 'POST', '{}')).status, 200)
  assert.equal((await call(documents, `/api/v1/cms/${denied.slug}/article/${id}/publish`, 'POST', '{}')).status, 403)
  assert.equal((await call(documents, `/api/v1/cms/${allowed.slug}/article/${id}`)).status, 200)
  assert.equal((await call(documents, `/api/v1/cms/${denied.slug}/article/${id}`)).status, 403)
  assert.equal((await call(documents, `/api/v1/cms/${allowed.slug}/article/${id}`, 'DELETE')).status, 200)
  assert.equal((await call(documents, `/api/v1/cms/${denied.slug}/article/${id}`, 'DELETE')).status, 403)
})
