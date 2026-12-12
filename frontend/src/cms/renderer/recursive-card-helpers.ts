import type { CmsCardTemplate, CmsDocument } from '../types';

export const SLOT_ORDER: (keyof CmsCardTemplate['slots'])[] = ['header', 'media', 'body', 'tags', 'metrics', 'children', 'actions'];

export function labelOf(doc: Partial<CmsDocument> & { id: string }): string {
  const first = Object.values(doc.data ?? {})[0];
  return typeof first === 'string' && first ? first : doc.slug ?? doc.id.slice(0, 8);
}
