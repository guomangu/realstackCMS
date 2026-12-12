import { cmsGet, cmsSend } from './client-base';
type Diff = { changedFields: string[]; preview: Record<string, { before?: string; after?: string }> };
type Revision = { id?: string; version?: number; createdAt?: string; publishedAt?: string; summary?: string; data?: Record<string, unknown>; diff?: Diff };
type SearchItem = { id?: string; title?: string; name?: string; slug?: string; path?: string; url?: string; excerpt?: string; entityUid?: string; hashtags?: string[] };
export const cmsCommunity = {
 docStats: (siteSlug: string, entityUid: string, slug: string) => cmsGet<{ readingMinutes?: number; wordCount?: number; likes?: number; commentsCount?: number }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/doc-stats/${encodeURIComponent(entityUid)}/${encodeURIComponent(slug)}`),
 navigation: (siteSlug: string) => cmsGet<{ items?: { label: string; href: string }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/navigation`),
 shareMeta: (siteSlug: string, path?: string, title?: string) => {
  const params = new URLSearchParams(); if (path) params.set('path', path); if (title) params.set('title', title);
  return cmsGet<{ url?: string; sharePath?: string; title?: string; rssUrl?: string; jsonFeedUrl?: string; feedXmlUrl?: string; feedJsonUrl?: string }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/share-meta${params.size ? `?${params}` : ''}`);
 },
 markdownUrl: (siteSlug: string, entityUid: string, slug: string) => `/api/v1/render/${encodeURIComponent(siteSlug)}/markdown/${encodeURIComponent(entityUid)}/${encodeURIComponent(slug)}`,
 summary: (siteSlug: string) => cmsGet<Record<string, unknown>>(`/api/v1/render/${encodeURIComponent(siteSlug)}/summary`),
 commentsThread: (siteSlug: string, opts?: { postSlug?: string; entityUid?: string }) => {
  const params = new URLSearchParams(); if (opts?.postSlug) params.set('postSlug', opts.postSlug); if (opts?.entityUid) params.set('entity', opts.entityUid);
  return cmsGet<{ items?: { id: string; createdAt?: string; data?: Record<string, unknown>; author?: string; handle?: string | null; postSlug?: string | null; body?: string; replies?: { id: string; createdAt?: string; data?: Record<string, unknown>; author?: string; handle?: string | null; postSlug?: string | null; body?: string; replies?: unknown[] }[] }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/comments${params.size ? `?${params}` : ''}`);
 },
 activity: (siteSlug: string, opts?: { kind?: 'post' | 'wiki' | 'comment'; limit?: number }) => {
  const params = new URLSearchParams(); if (opts?.kind) params.set('kind', opts.kind); if (opts?.limit) params.set('limit', String(opts.limit));
  return cmsGet<{ items?: { id?: string; kind: 'post' | 'wiki' | 'comment'; title: string; url: string; excerpt?: string; author?: string; likes?: number }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/activity${params.size ? `?${params}` : ''}`);
 },
 neighbors: (siteSlug: string, entityUid: string, slug: string) => cmsGet<{ prev?: { title: string; url: string } | null; next?: { title: string; url: string } | null }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/neighbors/${encodeURIComponent(entityUid)}/${encodeURIComponent(slug)}`),
 tags: (siteSlug: string, limit?: number) => cmsGet<{ items?: { tag: string; count: number }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/tags${limit ? `?limit=${encodeURIComponent(String(limit))}` : ''}`),
 contributors: (siteSlug: string, limit?: number) => cmsGet<{ items?: { id?: string; handle: string; displayName: string; postCount: number; wikiCount: number; totalLikes: number }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/contributors${limit ? `?limit=${encodeURIComponent(String(limit))}` : ''}`),
 trendingFeed: (siteSlug: string, opts?: { entity?: string; limit?: number }) => {
  const params=new URLSearchParams();if(opts?.entity)params.set('entity',opts.entity);if(opts?.limit)params.set('limit',String(opts.limit));
  return cmsGet<{ items?: { id: string; title: string; excerpt?: string; url: string; author?: string; likes: number; pinned?: boolean }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/trending${params.size?`?${params}`:''}`);
 },
 communityStats: (siteSlug: string) => cmsGet<{ siteSlug: string; publishedPosts: number; publishedWikiPages: number; publishedComments: number; totalLikes: number; contributorsCount: number }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/community-stats`),
 manifest: (siteSlug: string) => cmsGet<{ version: number; site: { slug: string; name: string }; theme: unknown; pages: unknown[]; entities: unknown[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/manifest.json`),
 wikiBacklinks: (siteSlug: string, slug: string, entityUid?: string) => {
  const query = entityUid ? `?entity=${encodeURIComponent(entityUid)}` : '';
  return cmsGet<{ total?: number; items?: { id: string; title: string; url: string; excerpt?: string }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/wiki-backlinks/${encodeURIComponent(slug)}${query}`);
 },
 authorProfile: (siteSlug: string, handle: string) => cmsGet<{ siteSlug: string; handle: string; totalDocuments: number; totalLikes: number; items: { id: string; entityUid: string; slug: string; title: string; excerpt: string; url: string; likes: number; imageUrl?: string; imageAlt?: string; createdAt?: string }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/authors/${encodeURIComponent(handle)}`),
 reactDocument: (siteSlug: string, entityUid: string, docId: string, type = 'like', delta = 1) => cmsSend<{ ok: boolean; likes: number; reactions: Record<string, number> }>('POST', `/api/v1/cms/${siteSlug}/${entityUid}/${encodeURIComponent(docId)}/react`, { type, delta }),
 wikiToc: (siteSlug: string) => cmsGet<{ sections?: { slug: string; name: string; items: { slug: string; title: string }[] }[] }>(`/api/v1/render/${siteSlug}/wiki-toc`),
 publicTypes: (siteSlug: string) => cmsGet<{ items?: { uid: string; displayName: string }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/types`),
 searchPublic: (siteSlug: string, query: string, entityUid?: string, limit?: number, tag?: string, sort?: 'relevance' | 'recent' | 'likes') => {
  const params = new URLSearchParams({ q: query });
  if (entityUid) params.set('entity', entityUid);
  if (limit) params.set('limit', String(limit));
  if (tag) params.set('tag', tag);
  if (sort) params.set('sort', sort);
  return cmsGet<{ items?: SearchItem[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/search?${params.toString()}`);
 },
 wikiHistory: (siteSlug: string, slug: string, entityUid?: string, includeDiff = true) => {
  const params = new URLSearchParams();
  if (entityUid) params.set('entity', entityUid);
  if (includeDiff) params.set('includeDiff', '1');
  return cmsGet<{ items?: Revision[]; revisions?: Revision[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/wiki-history/${encodeURIComponent(slug)}${params.size ? `?${params}` : ''}`);
 },
 formsDirectory: (siteSlug: string) => cmsGet<{ items?: { uid?: string; name: string; description?: string; fieldCount: number; stepsCount?: number }[] }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/forms`),
 publicFormStats: (siteSlug: string, uid: string) => cmsGet<{ name?: string; publishedSubmissions?: number }>(`/api/v1/render/${encodeURIComponent(siteSlug)}/forms/${encodeURIComponent(uid)}/stats`),
};
