import type { McpDeps } from './cms-mcp-handler.js'
import { ApiError } from '../lib/errors.js'
export async function updateSiteTheme(deps: McpDeps, args: Record<string, unknown>) {
  const site = await deps.sites.findBySlug(String(args.siteSlug))
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  const raw = args.themeTokens as Record<string, unknown> | undefined
  const themeTokens = raw ?? (args.mode ? { mode: args.mode, ...(args.colors ? { colors: args.colors } : {}) } : undefined)
  const siteVariables = (args.siteVariables ?? args.variables) as Record<string, unknown> | undefined
  if (themeTokens && themeTokens.mode !== undefined && !['dark', 'dim', 'light'].includes(String(themeTokens.mode))) throw new ApiError(400, 'INVALID_THEME', 'Mode de thème invalide.')
  if (siteVariables) for (const key of ['backgroundImageUrl', 'backgroundVideoUrl', 'logoUrl']) { const value = siteVariables[key]; if (value && !(typeof value === 'string' && (/^https?:\/\/[^\s]+$/.test(value) || /^\/api\/v1\/media\/[\w./-]+$/.test(value)) && !value.includes('..'))) throw new ApiError(400, 'INVALID_THEME_URL', 'URL de thème invalide.') }
  return deps.sites.update(site.id, { ...(themeTokens ? { themeTokens } : {}), ...(siteVariables ? { siteVariables } : {}) })
}
