import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { TicketStore } from '../cms/tickets/ticket-store.js'
import { ApiError } from '../lib/errors.js'

export function createTicketsRouter(deps: { store: TicketStore; sites: SiteStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const site = async (slug: string) => {
    const found = await deps.sites.findBySlug(slug)
    if (!found) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return found
  }
  const mapStoreError = (error: unknown): never => {
    if (error instanceof Error && error.message === 'TICKET_NOT_FOUND') {
      throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket introuvable.')
    }
    throw error
  }

  router.post('/api/v1/render/:siteSlug/tickets', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const body = z.object({ customerEmail: z.string().email(), subject: z.string(), priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'), body: z.string() }).parse(await c.req.json())
    const ticket = await deps.store.createTicket({ id: randomUUID(), siteId: currentSite.id, ticketNumber: randomUUID(), accessToken: randomUUID(), status: 'open', ...body })
    await deps.store.addMessage({ id: randomUUID(), siteId: currentSite.id, ticketId: ticket.id, senderType: 'customer', body: body.body })
    return c.json(ticket, 201)
  })
  router.get('/api/v1/render/:siteSlug/tickets/:token', async (c) => {
    const currentSite = await site(c.req.param('siteSlug')), ticket = await deps.store.getTicketByToken(c.req.param('token'))
    if (!ticket || ticket.siteId !== currentSite.id) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket introuvable.')
    return c.json(ticket)
  })
  router.post('/api/v1/render/:siteSlug/tickets/:token/messages', async (c) => {
    const currentSite = await site(c.req.param('siteSlug')), ticket = await deps.store.getTicketByToken(c.req.param('token'))
    if (!ticket || ticket.siteId !== currentSite.id) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket introuvable.')
    const body = z.object({ body: z.string().min(1) }).parse(await c.req.json())
    try { return c.json(await deps.store.addMessage({ id: randomUUID(), siteId: currentSite.id, ticketId: ticket.id, senderType: 'customer', body: body.body }), 201) }
    catch (error) { return mapStoreError(error) }
  })
  router.get('/api/v1/admin/sites/:siteSlug/tickets', async (c) => {
    await auth.authorize(c, 'sites:read')
    return c.json({ items: await deps.store.listTickets((await site(c.req.param('siteSlug'))).id) })
  })
  router.post('/api/v1/admin/sites/:siteSlug/tickets/:id/reply', async (c) => {
    await auth.authorize(c, 'sites:write')
    const currentSite = await site(c.req.param('siteSlug')), ticketId = c.req.param('id')
    if (!await deps.store.getTicketById(currentSite.id, ticketId)) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket introuvable.')
    const body = z.object({ body: z.string() }).parse(await c.req.json())
    try { return c.json(await deps.store.addMessage({ id: randomUUID(), siteId: currentSite.id, ticketId, senderType: 'agent', body: body.body }), 201) }
    catch (error) { return mapStoreError(error) }
  })
  router.patch('/api/v1/admin/sites/:siteSlug/tickets/:id/status', async (c) => {
    await auth.authorize(c, 'sites:write')
    const body = z.object({ status: z.enum(['open', 'in_progress', 'resolved', 'closed']) }).parse(await c.req.json())
    const ticket = await deps.store.updateStatus((await site(c.req.param('siteSlug'))).id, c.req.param('id'), body.status)
    if (!ticket) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket introuvable.')
    return c.json(ticket)
  })
  return router
}
