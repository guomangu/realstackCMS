export type PropBinding = { source: 'fixed' | 'data'; value: unknown; path?: string };
export type CanvasNode = { id: string; type: string; props?: Record<string, PropBinding | unknown>; slots?: Record<string, CanvasNode[]>; children?: CanvasNode[]; loopItems?: Record<string, unknown>[]; resolvedProps?: Record<string, unknown> };
export type ResolvedCanvasNode = CanvasNode & { resolvedProps?: Record<string, unknown> };
export type ComponentContract = { type: string; label: string; category: string; kind?: string; slots?: string[]; props: Record<string, { type: string; options?: string[] }>; propsSchema?: Record<string, string> };
export type GlobalRegionsMap = { header?: CanvasNode[][]; footer?: CanvasNode[][]; announcement?: CanvasNode[][]; sidebar?: CanvasNode[][]; all?: CanvasNode[][] };
export type GlobalRegion = { id: string; name: string; tree: CanvasNode[] };
export type CanvasPattern = { id: string; name: string; tree: CanvasNode[] };
export type TaxonomyVocabulary = { id: string; uid?: string; name: string; slug: string };
export type TaxonomyTerm = { id: string; vocabularyId: string; name: string; slug: string; parentId?: string | null };

export type RecipeSummary = { id: string; name: string; description: string; tags: string[]; entityUids: string[]; taxonomyUids: string[] };
