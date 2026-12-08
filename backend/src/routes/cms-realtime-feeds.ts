import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { EventBus } from '../cms/events/event-bus.js'
import type { CmsEvent } from '../cms/events/event-bus.js'
import type { Authorizer } from '../cms/auth/authorizer.js'
import { allowAllAuthorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

export function createRealtimeFeedsRouter(deps: { sites: SiteStore; events: EventBus; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  router.get('/api/v1/render/:siteSlug/realtime/events', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return streamSSE(c, async (stream) => {
      await stream.writeSSE({ event: 'connected', data: JSON.stringify({ type: 'connected' }) })
      if (c.req.query('once') === '1') return
      if (c.req.query('once') === '1') return
      const off = deps.events.on('*', (event) => {
        if (!isCommunityEvent(site.id, event)) return
        void stream.writeSSE({ event: event.type, data: JSON.stringify({ type: event.type, entityUid: event.entityUid ?? null, documentId: event.documentId ?? null, occurredAt: event.occurredAt }) }).catch(() => {})
      })
      await waitForClose(c.req.raw.signal, off)
    })
  })
  router.get('/api/v1/render/:siteSlug/realtime', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const entityUid = c.req.query('entityUid')
    return streamSSE(c, async (stream) => {
      await stream.writeSSE({ event: 'connected', data: JSON.stringify({ type: 'connected', entityUid: entityUid ?? null }) })
      if (c.req.query('once') === '1') return
      const off = deps.events.on('*', (event) => {
        if (!isCommunityEvent(site.id, event) || (entityUid && event.entityUid !== entityUid)) return
        void stream.writeSSE({ event: event.type, data: JSON.stringify({ type: event.type, entityUid: event.entityUid ?? null, documentId: event.documentId ?? null, occurredAt: event.occurredAt }) }).catch(() => {})
      })
      await waitForClose(c.req.raw.signal, off)
    })
  })
  router.get('/api/v1/admin/sites/:siteSlug/forms/events', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return streamSSE(c, async (stream) => {
      await stream.writeSSE({ event: 'connected', data: JSON.stringify({ type: 'connected' }) })
      if (c.req.query('once') === '1') return
      const off = deps.events.on('*', (event) => {
        if (event.siteId !== site.id || !['form.submitted', 'form.moderated'].includes(event.type)) return
        const payload = event.payload ?? {}
        void stream.writeSSE({ event: event.type, data: JSON.stringify({ type: event.type, formUid: payload.formUid ?? null, submissionId: payload.submissionId ?? event.documentId ?? null, moderationStatus: payload.moderationStatus ?? null, occurredAt: event.occurredAt }) }).catch(() => {})
      })
      await waitForClose(c.req.raw.signal, off)
    })
  })
  return router
}
export const isCommunityEvent = (siteId: string, event: CmsEvent): boolean => event.siteId === siteId && ['document.created', 'document.published', 'document.reacted', 'notification.created'].includes(event.type)
function waitForClose(signal: AbortSignal, off: () => void): Promise<void> {
  return new Promise((resolve) => {
    let guard: ReturnType<typeof setTimeout> | undefined
    const done = () => { signal.removeEventListener('abort', done); clearTimeout(guard); off(); resolve() }
    if (signal.aborted) { done(); return }
    signal.addEventListener('abort', done, { once: true })
    guard = setTimeout(done, 60_000)
    if (typeof guard === 'object' && 'unref' in guard) (guard as { unref: () => void }).unref()
  })
}
