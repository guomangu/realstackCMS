import { createHash, randomUUID } from 'node:crypto'
import type { EntityStore } from '../admin/entity-store.types.js'
import type { SiteStore } from '../admin/site-store.js'
import type { PageStore } from '../pages/page-repo.js'
import type { TaxonomyStore } from '../canvas/taxonomy-store.js'
export interface SiteBackup { id: string; siteId: string; createdAt: string; checksum: string; payload: Record<string, unknown> }
export interface BackupRepository { put(value: SiteBackup): Promise<void>; list(siteId: string): Promise<SiteBackup[]>; get(siteId: string, id: string): Promise<SiteBackup | null> }
export interface SiteBackupDeps { sites: SiteStore; entities: EntityStore; pages: PageStore; taxonomies: TaxonomyStore; backups: BackupRepository }
const canonical = (value: any): any => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])])) : value
const checksum = (value: unknown) => createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex')
export function createMemoryBackupRepository(): BackupRepository {
  const rows: SiteBackup[] = []
  return { put: async (value) => { rows.push(value) }, list: async (siteId) => rows.filter((row) => row.siteId === siteId), get: async (siteId, id) => rows.find((row) => row.siteId === siteId && row.id === id) ?? null }
}
export function createSiteBackupService(deps: SiteBackupDeps) {
  return {
    async create(siteId: string) {
      const site = await deps.sites.findById(siteId)
      if (!site) throw new Error('Site not found')
      const entities = await deps.entities.listBySite(siteId), pages = await deps.pages.listBySite(siteId)
      const taxonomies = await Promise.all((await deps.taxonomies.list(siteId)).map(async (taxonomy) => ({ ...taxonomy, terms: await deps.taxonomies.listTerms(siteId, taxonomy.id) })))
      const payload = { site, entities, pages, taxonomies }, backup = { id: randomUUID(), siteId, createdAt: new Date().toISOString(), checksum: checksum(payload), payload }
      await deps.backups.put(backup); return backup
    },
    list: (siteId: string) => deps.backups.list(siteId),
    async restore(siteId: string, backupId: string) {
      const backup = await deps.backups.get(siteId, backupId)
      if (!backup || checksum(backup.payload) !== backup.checksum) throw new Error('Backup missing or checksum mismatch')
      const payload = JSON.parse(JSON.stringify(backup.payload)) as { site: any; entities: any[]; pages: any[]; taxonomies: any[] }
      await deps.sites.update(siteId, { themeTokens: payload.site.themeTokens, siteVariables: payload.site.siteVariables, navigation: payload.site.navigation, seoDefaults: payload.site.seoDefaults, defaultLocale: payload.site.defaultLocale, locales: payload.site.locales, preferences: payload.site.preferences })
      for (const entity of payload.entities) if (!await deps.entities.findByUid(siteId, entity.uid)) {
        const { id: _id, siteId: _siteId, fields = [], ...input } = entity
        await deps.entities.create(siteId, input, fields.map(({ id: _fid, entityTypeId: _eid, ...field }: any) => field))
      }
      const currentPages = await deps.pages.listBySite(siteId)
      for (const page of payload.pages) { const { id, siteId: _siteId, version: _version, ...input } = page; const existing = currentPages.find((row) => row.path === page.path && row.locale === page.locale); await deps.pages.upsert(siteId, existing?.id ?? null, input) }
      for (const taxonomy of payload.taxonomies) { let target = (await deps.taxonomies.list(siteId)).find((item) => item.uid === taxonomy.uid); if (!target) target = await deps.taxonomies.create(siteId, taxonomy); const terms = await deps.taxonomies.listTerms(siteId, target.id); for (const term of taxonomy.terms) if (!terms.some((item) => item.slug === term.slug)) await deps.taxonomies.addTerm(siteId, target.id, term) }
      return { restored: true, entities: payload.entities.length, pages: payload.pages.length, taxonomies: payload.taxonomies.length }
    },
  }
}
