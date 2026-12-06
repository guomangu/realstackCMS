import { cmsGet, cmsSend } from './client-base';
import type { CanvasNode, CanvasPattern, ComponentContract, GlobalRegion } from '../types-canvas';
const base = (slug: string) => `/api/v1/admin/sites/${slug}`;
export const cmsCanvas = {
  components: (slug: string, signal?: AbortSignal) => cmsGet<{ items: ComponentContract[] }>(`${base(slug)}/canvas-components`, signal),
  saveComponent: (slug: string, body: Record<string, unknown>) => cmsSend('POST', `${base(slug)}/canvas-components`, body),
  validate: (slug: string, tree: CanvasNode[]) => cmsSend('POST', `${base(slug)}/canvas/validate`, { tree }),
  preview: (slug: string, tree: CanvasNode[]) => cmsSend<{ tree: CanvasNode[] }>('POST', `${base(slug)}/canvas/preview`, { tree }),
  regions: (slug: string, signal?: AbortSignal) => cmsGet<{ items: GlobalRegion[] }>(`${base(slug)}/regions`, signal),
  saveRegion: (slug: string, id: string, tree: CanvasNode[]) => cmsSend('PUT', `${base(slug)}/regions/${id}`, { tree }),
  patterns: (slug: string, signal?: AbortSignal) => cmsGet<{ items: CanvasPattern[] }>(`${base(slug)}/patterns`, signal),
  savePattern: (slug: string, body: Omit<CanvasPattern, 'id'>) => cmsSend('POST', `${base(slug)}/patterns`, body),
  patchPattern: (slug: string, id: string, body: Omit<CanvasPattern, 'id'>) => cmsSend('PATCH', `${base(slug)}/patterns/${id}`, body),
  page: (slug: string, id: string, tree: CanvasNode[]) => cmsSend('PATCH', `${base(slug)}/pages/${id}`, { tree }),
};
