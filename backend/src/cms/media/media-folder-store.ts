export interface MediaFolder { id: string; siteId: string; parentId: string | null; name: string; path: string; createdAt: Date }
export interface MediaFolderStore {
  list(siteId: string): Promise<MediaFolder[]>
  create(siteId: string, input: { parentId?: string | null; name: string; path?: string }): Promise<MediaFolder>
  update(siteId: string, id: string, patch: { parentId?: string | null; name?: string; path?: string }): Promise<MediaFolder | null>
  delete(siteId: string, id: string): Promise<boolean>
}
