import type { MediaRecord } from './media-repo.js'
export interface MediaDamRecord extends MediaRecord { folderId: string | null; caption: string }
export interface MediaFilters { q?: string; mimePrefix?: string; folderId?: string; sort?: string; limit?: number; offset?: number }
export interface MediaDamStore {
  list(siteId: string, filters: MediaFilters): Promise<{ items: MediaDamRecord[]; total: number }>
  patch(siteId: string, id: string, patch: Partial<Pick<MediaDamRecord, 'filename' | 'altText' | 'caption' | 'folderId' | 'focalX' | 'focalY' | 'mimeType' | 'sizeBytes' | 'variants'>>): Promise<MediaDamRecord | null>
  move(siteId: string, ids: string[], folderId: string | null): Promise<number>
  delete(siteId: string, ids: string[]): Promise<MediaDamRecord[]>
}
