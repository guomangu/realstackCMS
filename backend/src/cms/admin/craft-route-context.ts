import type { Context } from 'hono'
import { ApiError } from '../../lib/errors.js'

export async function getCraftSite(deps: any, context: Context) {
  const site = await deps.sites.findBySlug(context.req.param('siteSlug'))
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
  return site
}

export function getCraftDocumentId(context: Context) {
  const id = context.req.param('id')
  if (!id) throw new ApiError(400, 'DOCUMENT_ID_REQUIRED', 'Document ID required')
  return id
}
