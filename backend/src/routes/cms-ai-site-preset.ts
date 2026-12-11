import type { Hono } from 'hono'
import type { Authorizer } from '../cms/auth/authorizer.js'
import { compileMacroBlueprint } from '../cms/ai/ai-macro-blueprint.js'
import { expandSitePreset } from '../cms/ai/ai-site-preset-compiler.js'
import { ApiError } from '../lib/errors.js'

export function registerAiSitePresetRoute(router: Hono, auth: Authorizer): void {
  router.post('/api/v1/ai/site-presets/compile', async c => {
    const raw = await c.req.json().catch(() => ({})) as Record<string, unknown>, dryRun = Boolean(raw.dryRun)
    await auth.authorize(c, 'sites:write')
    const expanded = expandSitePreset(raw)
    if (!expanded.ok) throw new ApiError(400, 'PRESET_INVALID', 'Preset invalide.', { errors: expanded.errors })
    const result = compileMacroBlueprint(expanded)
    if (!result.ok) throw new ApiError(400, 'PRESET_INVALID', 'Preset invalide.', { errors: result.errors })
    return c.json({ compiled: true, dryRun, request: result.request, summary: result.summary })
  })
}
