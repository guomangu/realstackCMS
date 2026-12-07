import { randomUUID } from 'node:crypto'
import { ApiError } from '../../src/lib/errors.js'
import type { Page, PageInput, PageStore } from '../../src/cms/pages/page-repo.js'
export function memoryPageStore(pages: Map<string, Page>): PageStore {
  return {
    listBySite: async (siteId) => [...pages.values()].filter((page) => page.siteId === siteId),
    findPublishedByPath: async (siteId, path, locale) => [...pages.values()].find((page) => page.siteId === siteId && page.path === path && page.locale === locale && page.status === 'published') ?? null,
    findById: async (id) => pages.get(id) ?? null,
    upsert: async (siteId, id, input: PageInput) => {
      const page: Page = { id: id ?? randomUUID(), siteId, slug: input.slug, path: input.path, title: input.title, pageKind: input.pageKind ?? 'static', boundEntityUid: input.boundEntityUid ?? null, blocks: input.blocks ?? [], tree: input.tree, seo: input.seo ?? {}, status: input.status ?? 'draft', locale: input.locale ?? 'fr', version: 1 }
      pages.set(page.id, page); return page
    },
    softDelete: async (siteId, id) => { const page = [...pages.values()].find((row) => row.siteId === siteId && row.id === id); if (!page) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page introuvable.'); pages.delete(id) },
  }
}
