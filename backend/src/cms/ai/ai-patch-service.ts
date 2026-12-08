import { ApiError } from '../../lib/errors.js'
import type { ActorContext } from '../auth/authorizer.js'
import { applyBlueprint, type ApplierDeps } from './blueprint-applier.js'
import { exportSite } from './blueprint-export.js'
import { applyCompactPatch } from './ai-patch-compact.js'

export async function patchCompactSite(deps: ApplierDeps, siteSlug: string, operations: unknown, dryRun: boolean, key: string | undefined, actor: ActorContext) {
  const site = await deps.sites.findBySlug(siteSlug)
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  const patch = applyCompactPatch(await exportSite(deps, site.id), operations)
  if (!patch.ok) throw new ApiError(400, 'COMPACT_PATCH_INVALID', 'Patch compact invalide.', { errors: patch.errors })
  if (dryRun) return { applied: false, siteSlug, summary: patch.summary }
  const result = await applyBlueprint(deps, { blueprint: patch.blueprint, dryRun: false, strategy: 'upsert', idempotencyKey: key }, actor)
  return { applied: result.applied, replayed: result.replayed ?? false, siteSlug, snapshotId: result.snapshotId, summary: patch.summary }
}
