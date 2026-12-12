import type { CmsBookmark } from './api/cms-bookmarks-client';

export const storageKey = (slug: string) => `rs:visitor-jwt:${slug}`;
export const bookmarkHref = (site: string, item: CmsBookmark) => item.url ?? `/s/${site}/${item.entityUid === 'post' ? 'posts' : item.entityUid === 'wiki-page' ? 'wiki' : item.entityUid}/${item.slug ?? item.documentId}`;
export const subscribeToHydration = () => () => undefined;
export const getHydrationSnapshot = () => true;
export const getServerHydrationSnapshot = () => false;
