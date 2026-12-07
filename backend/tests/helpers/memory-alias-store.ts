import type { AliasRow, AliasStore } from '../../src/cms/pages/page-repo.js'
export function memoryAliasStore(aliases: Map<string, AliasRow>): AliasStore {
  return {
    findBySource: async (siteId, sourcePath) => aliases.get(`${siteId}:${sourcePath}`) ?? null,
    create: async (input) => { aliases.set(`${input.siteId}:${input.sourcePath}`, { sourcePath: input.sourcePath, targetPath: input.targetPath, httpCode: input.httpCode ?? 301, entityDocId: input.entityDocId ?? null }) },
    listBySite: async (siteId) => [...aliases.values()].filter((alias) => alias.sourcePath && aliases.get(`${siteId}:${alias.sourcePath}`) === alias),
  }
}
