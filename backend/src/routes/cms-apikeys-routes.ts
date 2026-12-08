import { Hono } from 'hono'
import { z } from 'zod'
import type { ApiKeyStore } from '../cms/apikeys/apikey-store.js'
import { API_KEY_SCOPE_MATRIX } from '../cms/apikeys/api-key-scopes.js'
import { createApiKeyService } from '../cms/apikeys/api-key-service.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { MiddlewareHandler } from 'hono'
import { createApiKeyQuotaService } from '../cms/apikeys/api-key-quota-service.js'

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
  r.get('/api/v1/admin/sites/:siteSlug/api-keys/:id/usage', async c => {
    await a.authorize(c, 'sites:read')
    const s = await d.sites.findBySlug(c.req.param('siteSlug'))
    if (!s) return c.json({ error: 'SITE_NOT_FOUND' }, 404)
    const id = c.req.param('id'), key = (await keys.list(s.id)).find(item => item.id === id)
    if (!key) return c.json({ error: 'API_KEY_NOT_FOUND' }, 404)
    return c.json({ id, usage: await keys.usage(s.id, c.req.query('period')), quota: key.quotaPerMinute ?? null })
  })
  r.patch('/api/v1/admin/sites/:siteSlug/api-keys/:id/quota', async c => {
    await a.authorize(c, 'sites:write')
    const s = await d.sites.findBySlug(c.req.param('siteSlug'))
    if (!s) return c.json({ error: 'SITE_NOT_FOUND' }, 404)
    const id = c.req.param('id'), key = (await keys.list(s.id)).find(item => item.id === id)
    if (!key) return c.json({ error: 'API_KEY_NOT_FOUND' }, 404)
    const { quota } = z.object({ quota: z.number().int().positive().nullable() }).parse(await c.req.json())
    const updated = await d.store.updateQuota(s.id, id, quota)
    return c.json(updated)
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

export function createApiKeyQuotaMiddleware(store: ApiKeyStore): MiddlewareHandler {
  const quotas = createApiKeyQuotaService(store)
  return async (c, next) => {
    const authorization = c.req.header('authorization') ?? ''
    const secret = authorization.match(/^Bearer\s+(rsk_[^\s]+)$/i)?.[1]
    if (secret) {
      const key = await store.verifyKey(secret)
      if (key) {
        if (key.quotaPerMinute) {
          const result = await quotas.consume({ siteId: key.siteId, keyId: key.id, limitPerMin: key.quotaPerMinute })
          if (quotas.exceeded(result)) return c.json({ error: 'API_KEY_QUOTA_EXCEEDED', quota: key.quotaPerMinute, remaining: 0, resetsAt: result.resetsAt }, 429)
        } else await store.recordUsage(key.siteId, `api-key:${key.id}`, 1)
      }
    }
    await next()
  }
}
