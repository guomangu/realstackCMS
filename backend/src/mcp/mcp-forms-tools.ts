import type { McpDeps } from './cms-mcp-handler.js'
import { ApiError } from '../lib/errors.js'

export async function callFormsMcp(deps: McpDeps, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (!deps.forms) throw new ApiError(501, 'FORMS_DISABLED', 'Store de formulaires non branché.')
  const site = await deps.sites.findBySlug(String(args.siteSlug ?? ''))
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  if (name === 'cms_list_forms') return { items: await deps.forms.listForms(site.id) }
  if (name === 'cms_upsert_form') {
    const form = args.form && typeof args.form === 'object' ? args.form as Record<string, unknown> : args
    return deps.forms.upsertForm({ ...form, siteId: site.id } as never)
  }
  throw new ApiError(400, 'UNKNOWN_TOOL', `Outil inconnu : ${name}`)
}
