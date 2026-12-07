import { cmsGet, cmsSend } from './client-base';
const base = (siteSlug: string) => `/api/v1/public/${siteSlug}/bookmarks`;
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
export type CmsBookmark = { entityUid: string; documentId: string; slug?: string | null; title?: string | null; url?: string; createdAt?: string };
export const cmsBookmarks = {
 list: (siteSlug: string, token: string, signal?: AbortSignal) => cmsGet<{ items: CmsBookmark[] }>(base(siteSlug), signal, { headers: auth(token) }),
 save: (siteSlug: string, token: string, item: CmsBookmark) => cmsSend<{ ok: boolean; item?: CmsBookmark }>('POST', base(siteSlug), item, undefined, auth(token)),
 remove: (siteSlug: string, token: string, entityUid: string, documentId: string) => cmsSend<{ ok: boolean }>('DELETE', `${base(siteSlug)}/${encodeURIComponent(entityUid)}/${encodeURIComponent(documentId)}`, undefined, undefined, auth(token)),
};
