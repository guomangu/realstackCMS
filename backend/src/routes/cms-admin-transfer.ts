import { Hono } from 'hono'
import { createHash, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { TransferBundle, TransferDeps, TransferStage } from '../cms/transfer/transfer-service.js'
import type { SnapshotStore } from '../cms/ai/snapshot-store.js'
import { exportSite, importSite } from '../cms/transfer/transfer-service.js'
import { ApiError } from '../lib/errors.js'
import { cloneSite } from '../cms/transfer/site-clone.js'

const stages = z.array(z.enum(['schemas', 'content', 'media', 'config'])).optional()
export function createAdminTransferRouter(deps: TransferDeps & { sites: SiteStore; authorizer?: Authorizer; snapshots?: SnapshotStore }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const backups = new Map<string, { id: string; siteId: string; createdAt: string; bundle: TransferBundle }>()
  const sid = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site.id }
  const base = '/api/v1/admin/sites/:siteSlug/transfer'
  router.post(`${base}/export`, async (c) => { await auth.authorize(c, 'site:read'); const b = z.object({ only: stages, exclude: stages }).parse(await c.req.json().catch(() => ({}))); return c.json(await exportSite(deps, await sid(c.req.param('siteSlug')), b as { only?: TransferStage[]; exclude?: TransferStage[] })) })
  router.post(`${base}/import`, async (c) => { await auth.authorize(c, 'site:write'); const b = z.object({ bundle: z.unknown(), dryRun: z.boolean().default(false), strategy: z.enum(['merge', 'restore', 'skip']).default('merge') }).parse(await c.req.json()); return c.json(await importSite(deps, await sid(c.req.param('siteSlug')), b.bundle as TransferBundle, b)) })
  const canonical = (value: any): any => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])])) : value
  const checksum = (bundle: TransferBundle) => createHash('sha256').update(JSON.stringify(canonical(bundle))).digest('hex')
  router.get('/api/v1/admin/sites/:siteSlug/backups', async (c) => {
    await auth.authorize(c, 'site:read'); const siteId = await sid(c.req.param('siteSlug'))
    if (deps.snapshots) return c.json({ items: (await deps.snapshots.listBySite(siteId, 500)).filter((row) => row.label.startsWith('site-backup:')).map((row) => ({ id: row.id, siteId, createdAt: row.createdAt })) })
    return c.json({ items: [...backups.values()].filter((backup) => backup.siteId === siteId).map(({ bundle: _bundle, ...backup }) => backup) })
  })
  router.post('/api/v1/admin/sites/:siteSlug/backups', async (c) => {
    await auth.authorize(c, 'site:write'); const only = z.object({ only: stages }).parse(await c.req.json().catch(() => ({}))).only, siteId = await sid(c.req.param('siteSlug')), bundle = await exportSite(deps, siteId, { only }), digest = checksum(bundle)
    if (deps.snapshots) { const row = await deps.snapshots.create({ siteId, label: `site-backup:${digest}`, source: 'manual', payload: { bundle, checksum: digest } }); return c.json({ id: row.id, siteId, createdAt: row.createdAt }, 201) }
    const backup = { id: randomUUID(), siteId, createdAt: new Date().toISOString(), bundle }; backups.set(backup.id, backup); return c.json({ id: backup.id, siteId, createdAt: backup.createdAt }, 201)
  })
  router.post('/api/v1/admin/sites/:siteSlug/backups/:id/restore', async (c) => {
    await auth.authorize(c, 'site:write'); const siteId = await sid(c.req.param('siteSlug')), id = c.req.param('id')
    if (deps.snapshots) { const row = await deps.snapshots.findById(id), payload = row?.payload as { bundle?: TransferBundle; checksum?: string } | undefined; if (!row || row.siteId !== siteId || !row.label.startsWith('site-backup:') || !payload?.bundle || payload.checksum !== checksum(payload.bundle)) throw new ApiError(404, 'BACKUP_NOT_FOUND', 'Backup introuvable ou invalide.'); return c.json(await importSite(deps, siteId, payload.bundle, { dryRun: false, strategy: 'restore' })) }
    const backup = backups.get(id); if (!backup || backup.siteId !== siteId) throw new ApiError(404, 'BACKUP_NOT_FOUND', 'Backup introuvable.'); return c.json(await importSite(deps, siteId, backup.bundle, { dryRun: false, strategy: 'restore' }))
  })
  router.post('/api/v1/admin/sites/:siteSlug/clone', async (c) => { await auth.authorize(c, 'site:write'); const src = await sid(c.req.param('siteSlug')); const body = z.object({ slug: z.string(), name: z.string().optional(), includeContent: z.boolean().optional() }).parse(await c.req.json()); return c.json(await cloneSite(deps, src, body), 201) })
  return router
}
