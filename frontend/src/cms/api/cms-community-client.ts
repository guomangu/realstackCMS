import { cmsGet, cmsSend } from './client-base';
export const cmsCommunity = {
  reactDocument: (siteSlug: string, entityUid: string, docId: string, type = 'like', delta = 1) => cmsSend<{ ok: boolean; likes: number; reactions: Record<string, number> }>('POST', `/api/v1/cms/${siteSlug}/${entityUid}/${encodeURIComponent(docId)}/react`, { type, delta }),
  wikiToc: (siteSlug: string) => cmsGet<{ sections?: { slug: string; name: string; items: { slug: string; title: string }[] }[] }>(`/api/v1/render/${siteSlug}/wiki-toc`),
};
