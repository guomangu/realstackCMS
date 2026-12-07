import { ApiError } from '../../lib/errors.js'
import type { TransferDeps } from './transfer-service.js'
import { exportSite, importSite } from './transfer-service.js'
import { copyCloneCanvas } from './site-clone-canvas.js'

export async function cloneSite(deps: TransferDeps, srcSiteId: string, opts: { slug: string; name?: string; includeContent?: boolean }) {
  if (!/^[a-z][a-z0-9-]*$/.test(opts.slug)) throw new ApiError(400, 'INVALID_SITE_SLUG', 'Slug invalide.')
  if (await deps.sites.findBySlug(opts.slug)) throw new ApiError(409, 'SITE_ALREADY_EXISTS', 'Un site avec ce slug existe déjà.')
  const source = await deps.sites.findById(srcSiteId)
  if (!source) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  const created = await deps.sites.create({ slug: opts.slug, name: opts.name ?? `${source.name} (copie)` })
  const exclude = opts.includeContent === false ? ['content', 'media'] as const : ['media'] as const
  const bundle = await exportSite(deps, srcSiteId, { exclude: [...exclude] })
  const imported = await importSite(deps, created.id, bundle, { preserveStatus: opts.includeContent !== false })
  const canvas = await copyCloneCanvas(deps, srcSiteId, created.id)
  return { site: created, clonedFrom: source.slug, counts: { schemas: imported.counts.schemas, documents: imported.counts.documents, forms: bundle.forms?.length ?? 0, ...canvas } }
}
