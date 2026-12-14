import { ClientApiError, requestJson } from '@/lib/api';
import { resolveMediaUrl } from './cms-media-client';

const base = (slug: string) => `/api/v1/public/${encodeURIComponent(slug)}/social/stories`;
const auth = (jwt: string) => ({ Authorization: `Bearer ${jwt}` });

export function resolveSocialStoryMediaUrl(siteSlug: string, storyId: string, media: string): string | undefined {
  if (!media.startsWith('/') || media.startsWith('//')) return undefined;
  try {
    const sentinel = 'https://stories.invalid';
    const parsed = new URL(media, sentinel);
    const expected = `${base(siteSlug)}/${encodeURIComponent(storyId)}/media`;
    if (parsed.origin !== sentinel || parsed.pathname !== expected || !parsed.searchParams.get('sig')) return undefined;
    return resolveMediaUrl(`${parsed.pathname}${parsed.search}`);
  } catch { return undefined; }
}

export type SocialStory = {
  id: string;
  author: string;
  authorId: string;
  media: string;
  createdAt: string;
  expiresAt: string;
  seenByMe: boolean;
  isOwn: boolean;
  caption?: string;
  altText?: string;
};

export type StoryUploadFile = Blob | { uri: string; name: string; type: string };

export const cmsSocialStories = {
  list: (slug: string, jwt: string, signal?: AbortSignal) =>
    requestJson<{ items: SocialStory[] }>(base(slug), { signal, headers: auth(jwt) }).catch(error => {
      if (error instanceof ClientApiError && error.status === 404) return { items: [] };
      throw error;
    }),
  create: (slug: string, jwt: string, file: StoryUploadFile, caption: string) => {
    const form = new FormData();
    form.append('file', file as Blob);
    form.append('caption', caption.trim());
    return requestJson<{ story: SocialStory }>(base(slug), { method: 'POST', headers: auth(jwt), body: form }, 30_000);
  },
  markSeen: (slug: string, id: string, jwt: string) =>
    requestJson<{ storyId: string; seenByMe: boolean }>(`${base(slug)}/${encodeURIComponent(id)}/seen`, { method: 'POST', headers: auth(jwt) }),
  remove: (slug: string, id: string, jwt: string) =>
    requestJson<{ deleted: boolean }>(`${base(slug)}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: auth(jwt) }),
};
