import { cmsGet, cmsSend } from './client-base';
export const cmsCommunity = {
  reactDocument: (siteSlug: string, entityUid: string, docId: string, type = 'like', delta = 1) => cmsSend<{ ok: boolean; likes: number; reactions: Record<string, number> }>('POST', `/api/v1/cms/${siteSlug}/${entityUid}/${encodeURIComponent(docId)}/react`, { type, delta }),
  wikiToc: (siteSlug: string) => cmsGet<{ sections?: { slug: string; name: string; items: { slug: string; title: string }[] }[] }>(`/api/v1/render/${siteSlug}/wiki-toc`),
  searchPublic: (siteSlug: string, query: string, entity?: string, limit?: number) => {
    const params = new URLSearchParams({ q: query });
    if (entity) params.set('entity', entity);
    if (limit) params.set('limit', String(limit));
    return cmsGet<{ items?: { id?: string; title?: string; name?: string; slug?: string; path?: string; url?: string; excerpt?: string; entityUid?: string }[] }>(`/api/v1/render/${siteSlug}/search?${params.toString()}`);
  },
  wikiHistory: (siteSlug: string, slug: string, entityUid?: string) => cmsGet<{ items?: { id?: string; version?: number; createdAt?: string; publishedAt?: string; summary?: string; data?: Record<string, unknown> }[]; revisions?: { id?: string; version?: number; createdAt?: string; publishedAt?: string; summary?: string; data?: Record<string, unknown> }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/wiki-history/${encodeURIComponent(slug)}${entityUid ? `?entity=${encodeURIComponent(entityUid)}` : ''}`),
};
