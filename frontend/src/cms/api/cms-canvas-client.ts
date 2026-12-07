import { cmsGet, cmsSend } from './client-base';
import type { CanvasNode, CanvasPattern, ComponentContract, GlobalRegion, RecipeSummary } from '../types-canvas';
const base = (slug: string) => `/api/v1/admin/sites/${slug}`;
export const cmsCanvas = {
  recipes: (signal?: AbortSignal) => cmsGet<{ items: RecipeSummary[] }>('/api/v1/admin/recipes', signal),
  applyRecipe: (slug: string, recipeId: string) => cmsSend<{ applied: boolean; recipeId: string; homePageId?: string }>('POST', `${base(slug)}/recipes/${recipeId}/apply`, {}),
  components: (slug: string, signal?: AbortSignal) => cmsGet<{ items: ComponentContract[] }>(`${base(slug)}/canvas-components`, signal),
  saveComponent: (slug: string, body: Record<string, unknown>) => cmsSend('POST', `${base(slug)}/canvas-components`, body),
  validate: (slug: string, tree: CanvasNode[]) => cmsSend('POST', `${base(slug)}/canvas/validate`, { tree }),
  preview: (slug: string, tree: CanvasNode[]) => cmsSend<{ tree: CanvasNode[] }>('POST', `${base(slug)}/canvas/preview`, { tree }),
  generateCanvas: (siteSlug: string, body: { prompt: string; entityUid?: string }) => cmsSend<{ tree: CanvasNode[]; entityUid?: string }>('POST', `/api/v1/admin/sites/${siteSlug}/canvas/generate`, body),
  queryPreview: (siteSlug: string, body: Record<string, unknown>) => cmsSend('POST', `${base(siteSlug)}/canvas/query-preview`, body),
  previewComponent: (siteSlug: string, uid: string, props: Record<string, unknown> = {}) => cmsSend<{ uid: string; html: string; css: string }>('POST', `/api/v1/admin/sites/${siteSlug}/canvas-components/${encodeURIComponent(uid)}/preview`, { props }),
  deleteComponent: (siteSlug: string, uid: string) => cmsSend<{ deleted: boolean }>('DELETE', `/api/v1/admin/sites/${siteSlug}/canvas-components/${encodeURIComponent(uid)}`),
  regions: (slug: string, signal?: AbortSignal) => cmsGet<{ items: GlobalRegion[] }>(`${base(slug)}/regions`, signal),
  createRegion: (slug: string, body: Record<string, unknown>) => cmsSend('POST', `${base(slug)}/regions`, body),
  saveRegion: (slug: string, id: string, payload: CanvasNode[] | { tree?: CanvasNode[]; visibilityRules?: Record<string, string[]> }) => cmsSend('PATCH', `${base(slug)}/regions/${id}`, Array.isArray(payload) ? { tree: payload } : payload),
  patterns: (slug: string, signal?: AbortSignal) => cmsGet<{ items: CanvasPattern[] }>(`${base(slug)}/patterns`, signal),
  deletePattern: (slug: string, id: string) => cmsSend('DELETE', `${base(slug)}/patterns/${id}`),
  savePattern: (slug: string, body: Omit<CanvasPattern, 'id'>) => cmsSend('POST', `${base(slug)}/patterns`, body),
  patchPattern: (slug: string, id: string, body: Omit<CanvasPattern, 'id'>) => cmsSend('PATCH', `${base(slug)}/patterns/${id}`, body),
  page: (slug: string, id: string, tree: CanvasNode[]) => cmsSend('PATCH', `${base(slug)}/pages/${id}`, { tree }),
};
