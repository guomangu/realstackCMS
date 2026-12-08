import { Hono } from 'hono'
import { z } from 'zod'
import type { ApiKeyStore } from '../cms/apikeys/apikey-store.js'
import { API_KEY_SCOPE_MATRIX } from '../cms/apikeys/api-key-scopes.js'
import { createApiKeyService } from '../cms/apikeys/api-key-service.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'

const scopes = [...Object.keys(API_KEY_SCOPE_MATRIX), '*']
export function createApiKeysRouter(d: { store: ApiKeyStore; sites: SiteStore; authorizer?: Authorizer }): Hono {
  const r = new Hono(), a = d.authorizer ?? allowAllAuthorizer, keys = createApiKeyService(d.store)
  r.get('/api/v1/admin/sites/:siteSlug/api-keys/scopes', async c => {
    await a.authorize(c, 'sites:read')
    if (!await d.sites.findBySlug(c.req.param('siteSlug'))) return c.json({ error: 'SITE_NOT_FOUND' }, 404)
    return c.json({ items: scopes.map(scope => ({ scope })) })
  })
  r.get('/api/v1/admin/sites/:siteSlug/api-keys', async c => {
    await a.authorize(c, 'sites:read')
    const s = await d.sites.findBySlug(c.req.param('siteSlug'))
    return c.json({ items: s ? await keys.list(s.id) : [] })
  })
  r.post('/api/v1/admin/sites/:siteSlug/api-keys', async c => {
    await a.authorize(c, 'sites:write')
    const s = await d.sites.findBySlug(c.req.param('siteSlug'))
    if (!s) return c.json({ error: 'SITE_NOT_FOUND' }, 404)
    const b = z.object({ name: z.string().min(1), scopes: z.array(z.string().refine(scope => scope === '*' || scope in API_KEY_SCOPE_MATRIX)).default([]) }).parse(await c.req.json())
    const created = await keys.create(s.id, b.name, b.scopes)
    return c.json({ key: created.key, secret: created.secret }, 201)
  })
  r.delete('/api/v1/admin/sites/:siteSlug/api-keys/:id', async c => {
    await a.authorize(c, 'sites:write')
    const s = await d.sites.findBySlug(c.req.param('siteSlug'))
    return c.json({ revoked: s ? await keys.revoke(s.id, c.req.param('id')) : false })
  })
  const usage = async (c: Parameters<Authorizer['authorize']>[0], siteSlug: string, period?: string) => {
    await a.authorize(c, 'sites:read')
    const s = await d.sites.findBySlug(siteSlug)
    return s ? await keys.usage(s.id, period) : {}
  }
  r.get('/api/v1/admin/sites/:siteSlug/usage', async c => c.json({ usage: await usage(c, c.req.param('siteSlug'), c.req.query('period')) }))
  r.get('/api/v1/admin/sites/:siteSlug/api-usage', async c => c.json({ requests: (await usage(c, c.req.param('siteSlug'), c.req.query('period'))).requests ?? 0 }))
  return r
}
