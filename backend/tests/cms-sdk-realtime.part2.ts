import { assert, describe, it, createApp, createEventBus, generateSdk, pascalCase, isPreviewEvent, createCmsContext, SiteSchema, createMemoryStores, fakeSchema } from './cms-sdk-realtime.support.js'
import type { Authorizer } from '../src/cms/auth/authorizer.js'
import { ApiError } from '../src/lib/errors.js'
describe('Live Preview SSE', () => {
  it('isPreviewEvent filtre les événements du canal', () => {
    assert.equal(isPreviewEvent('preview.updated'), true)
    assert.equal(isPreviewEvent('document.updated'), true)
    assert.equal(isPreviewEvent('document.deleted'), false)
  })

  it('flux SSE : heartbeat puis preview.updated du bon site uniquement, 401 sans token quand exigé', async () => {
    const m = createMemoryStores()
    const events = createEventBus()
    await m.sites.create({ slug: 'demo', name: 'Démo' })
    const site = (await m.sites.findBySlug('demo'))!

    const app = createApp({ realtime: { sites: m.sites, events, heartbeatMs: 20 } })
    const res = await app.request('/api/v1/realtime/preview?siteSlug=demo')
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/)

    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    const readChunk = async (timeoutMs = 2_000): Promise<string> => {
      const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout SSE')), timeoutMs))
      const { value } = await Promise.race([reader.read(), timeout])
      return decoder.decode(value)
    }

    const first = await readChunk()
    assert.match(first, /event: heartbeat/)

    await events.emit({ type: 'preview.updated', siteId: 'autre-site', documentId: 'x' })
    await events.emit({ type: 'preview.updated', siteId: site.id, documentId: 'd1', entityUid: 'article' })
    const second = await readChunk()
    assert.match(second, /event: preview\.updated/)
    assert.match(second, /"documentId":"d1"/)
    assert.match(second, /"entityUid":"article"/)
    await reader.cancel()

    // Un token explicite prévaut; son absence autorise la session content:read.
    const scopes: string[] = []
    const sessionAuth: Authorizer = { authorize: async (c, scope) => {
      scopes.push(scope)
      if (c.req.header('cookie') !== 'studio_session=valid') throw new ApiError(401, 'SESSION_REQUIRED', 'Session required.')
      return { type: 'user', id: 'user-1', scopes: [scope] }
    } }
    const appTok = createApp({ realtime: { sites: m.sites, events, authorizer: sessionAuth, previewToken: 'tok123', heartbeatMs: 20 } })
    assert.equal((await appTok.request('/api/v1/realtime/preview?siteSlug=demo')).status, 401)
    const sessionRes = await appTok.request('/api/v1/realtime/preview?siteSlug=demo', { headers: { cookie: 'studio_session=valid' } })
    assert.equal(sessionRes.status, 200)
    await sessionRes.body?.cancel()
    assert.deepEqual(scopes, ['content:read', 'content:read'])
    assert.equal((await appTok.request('/api/v1/realtime/preview?siteSlug=demo&token=bad', { headers: { cookie: 'studio_session=valid' } })).status, 401)
    const tokRes = await appTok.request('/api/v1/realtime/preview?siteSlug=demo&token=tok123')
    assert.equal(tokRes.status, 200)
    await tokRes.body?.cancel()
    assert.equal((await app.request('/api/v1/realtime/preview?siteSlug=inconnu')).status, 404)
  })
})
