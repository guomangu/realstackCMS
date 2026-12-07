import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { EmailService } from '../cms/email/email-service.js'
import { assertPublicHttpUrl } from '../cms/webhooks/ssrf-guard.js'

export function createAdminEmailRouter(deps: { email: EmailService; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  router.get('/api/v1/admin/email/config', async (c) => { await auth.authorize(c, 'email:read'); return c.json(deps.email.config()) })
  router.put('/api/v1/admin/email/config', async (c) => { await auth.authorize(c, 'email:write'); const body = z.object({ provider: z.enum(['console', 'webhook', 'smtp']).optional(), from: z.string().max(200).optional(), webhookUrl: z.string().url().optional(), smtpHost: z.string().max(200).optional(), smtpPort: z.number().int().min(1).max(65535).optional() }).parse(await c.req.json()); if (body.webhookUrl) await assertPublicHttpUrl(body.webhookUrl); return c.json(deps.email.update ? deps.email.update(body) : deps.email.config()) })
  router.post('/api/v1/admin/email/test', async (c) => { await auth.authorize(c, 'email:write'); const { to } = z.object({ to: z.string().email() }).parse(await c.req.json()); await deps.email.send(to, 'RealStackCMS email test', 'Email provider is working.'); return c.json({ sent: true }) })
  return router
}
