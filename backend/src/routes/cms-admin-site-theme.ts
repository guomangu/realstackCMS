import { Hono } from 'hono'
import { z } from 'zod'
import type { AdminSitesDeps } from './cms-admin-sites.js'
import { allowAllAuthorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'
import { normalizeSiteTheme } from '../cms/pages/site-theme.js'
const url = z.string().transform((v) => v.trim()).refine((v) => v === '' || (/^(https?:\/\/[^\s]+|\/api\/v1\/media\/[A-Za-z0-9_./-]+)$/.test(v) && !v.includes('..')), 'URL invalide').transform((v) => v || undefined).optional().nullable()
const color = z.string().regex(/^#[0-9a-f]{6}$/i).refine((v) => !['#000000', '#ffffff'].includes(v.toLowerCase()), 'Couleur trop contrastée')
const Schema = z.object({ mode: z.enum(['dark', 'dim', 'light']).optional(), allowUserModeSwitch: z.boolean().optional(), colors: z.object({ background: color, surface: color, text: color, border: color, accent: color }).partial().strict().optional(), variables: z.object({ backgroundImageUrl: url, backgroundVideoUrl: url, logoUrl: url, customVars: z.record(z.string(), z.unknown()).optional() }).partial().strict().optional() })
export function createAdminSiteThemeRouter(deps: AdminSitesDeps): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  router.get('/api/v1/admin/sites/:siteSlug/theme', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return c.json(normalizeSiteTheme(site.themeTokens, site.siteVariables))
  })
  router.get('/api/v1/admin/sites/:siteSlug/theme/export', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return c.json({ version: 1, siteSlug: site.slug, theme: normalizeSiteTheme(site.themeTokens, site.siteVariables), exportedAt: new Date().toISOString() })
  })
  router.post('/api/v1/admin/sites/:siteSlug/theme/import', async (c) => {
    await auth.authorize(c, 'site:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const input = z.object({ version: z.literal(1).optional(), theme: Schema.strict() }).strict().parse(await c.req.json()), variables = input.theme.variables ?? {}
    const siteVariables = { ...(site.siteVariables ?? {}), ...variables, ...(variables.customVars ? { customVars: { ...((site.siteVariables?.customVars as Record<string, unknown> | undefined) ?? {}), ...variables.customVars } } : {}) }
    const themeTokens = { ...site.themeTokens, ...(input.theme.mode ? { mode: input.theme.mode } : {}), ...(input.theme.allowUserModeSwitch !== undefined ? { allowUserModeSwitch: input.theme.allowUserModeSwitch } : {}), ...(input.theme.colors ? { colors: { ...(site.themeTokens.colors as Record<string, unknown> ?? {}), ...input.theme.colors } } : {}) }
    await deps.sites.update(site.id, { themeTokens, siteVariables })
    return c.json({ version: 1, siteSlug: site.slug, theme: normalizeSiteTheme(themeTokens, siteVariables) })
  })
  router.patch('/api/v1/admin/sites/:siteSlug/theme', async (c) => {
    await auth.authorize(c, 'site:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const input = Schema.parse(await c.req.json()), variables = input.variables ?? {}
    const siteVariables = { ...(site.siteVariables ?? {}), ...variables, ...(variables.customVars ? { customVars: { ...((site.siteVariables?.customVars as Record<string, unknown> | undefined) ?? {}), ...variables.customVars } } : {}) }
    const themeTokens = { ...site.themeTokens, ...(input.mode ? { mode: input.mode } : {}), ...(input.allowUserModeSwitch !== undefined ? { allowUserModeSwitch: input.allowUserModeSwitch } : {}), ...(input.colors ? { colors: { ...(site.themeTokens.colors as Record<string, unknown> ?? {}), ...input.colors } } : {}) }
    await deps.sites.update(site.id, { themeTokens, siteVariables })
    return c.json(normalizeSiteTheme(themeTokens, siteVariables))
  })
  return router
}
