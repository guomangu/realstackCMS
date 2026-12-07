import type { Hono } from 'hono'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { FormStore } from './forms-store.js'
import { ApiError } from '../../../../lib/errors.js'

type SiteLookup = (c: { req: { param: (key: string) => string } }) => Promise<{ id: string }>
export function registerFormsSchemaIo(router: Hono, deps: { store: FormStore; parse: (value: unknown) => Record<string, unknown> }, auth: Authorizer, siteOf: SiteLookup): void {
  router.post('/api/v1/admin/sites/:siteSlug/forms/import', async (c) => {
    await auth.authorize(c, 'site:write')
    const site = await siteOf(c), body = await c.req.json().catch(() => ({}))
    const raw = body && typeof body === 'object' && 'schema' in body ? (body as { schema: unknown }).schema : body && typeof body === 'object' && 'form' in body ? (body as { form: unknown }).form : body
    const form = await deps.store.upsertForm({ ...deps.parse(stripMetadata(raw)), siteId: site.id } as never)
    return c.json({ form, imported: true }, 201)
  })
  router.get('/api/v1/admin/sites/:siteSlug/forms/:uid/export', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await siteOf(c), form = await deps.store.findFormByUid(site.id, c.req.param('uid'))
    if (!form) throw new ApiError(404, 'FORM_NOT_FOUND', 'Formulaire introuvable.')
    const { id: _id, siteId: _siteId, ...schema } = form
    return c.json({ version: 1, form: schema })
  })
}
function stripMetadata(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value as Record<string, unknown>
  const { id: _id, siteId: _siteId, createdAt: _createdAt, updatedAt: _updatedAt, ...schema } = value as Record<string, unknown>
  return schema
}
