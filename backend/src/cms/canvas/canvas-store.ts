export type CanvasRecord = Record<string, unknown> & { id: string; siteId: string; uid?: string; slug?: string; deletedAt?: Date | null }
export interface CanvasStore {
  listComponents(siteId: string): Promise<CanvasRecord[]>; saveComponent(siteId: string, uid: string, value: Record<string, unknown>): Promise<CanvasRecord>; deleteComponent(siteId: string, uid: string): Promise<boolean>
  listRegions(siteId: string): Promise<CanvasRecord[]>; saveRegion(siteId: string, id: string | null, value: Record<string, unknown>): Promise<CanvasRecord>; deleteRegion(siteId: string, id: string): Promise<boolean>
  listPatterns(siteId: string): Promise<CanvasRecord[]>; savePattern(siteId: string, value: Record<string, unknown>, id?: string | null): Promise<CanvasRecord>; deletePattern(siteId: string, id: string): Promise<boolean>
}
