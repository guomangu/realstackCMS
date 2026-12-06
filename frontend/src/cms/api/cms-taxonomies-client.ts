import { cmsGet, cmsSend } from './client-base';
import type { TaxonomyTerm, TaxonomyVocabulary } from '../types-canvas';
const base = (slug: string) => `/api/v1/admin/sites/${slug}/taxonomies`;
export const cmsTaxonomies = {
  vocabularies: (slug: string, signal?: AbortSignal) => cmsGet<{ items: TaxonomyVocabulary[] }>(base(slug), signal),
  terms: (slug: string, id: string, signal?: AbortSignal) => cmsGet<{ items: TaxonomyTerm[] }>(`${base(slug)}/${id}/terms`, signal),
  createVocabulary: (slug: string, body: Record<string, unknown>) => cmsSend('POST', base(slug), body),
  createTerm: (slug: string, id: string, body: Record<string, unknown>) => cmsSend('POST', `${base(slug)}/${id}/terms`, body),
  patchTerm: (slug: string, id: string, term: string, body: Record<string, unknown>) => cmsSend('PATCH', `${base(slug)}/${id}/terms/${term}`, body),
  deleteTerm: (slug: string, id: string, term: string) => cmsSend('DELETE', `${base(slug)}/${id}/terms/${term}`),
};
