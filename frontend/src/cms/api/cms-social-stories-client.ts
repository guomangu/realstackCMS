import { ClientApiError, requestJson } from '@/lib/api';

const base = (slug: string) => `/api/v1/public/${encodeURIComponent(slug)}/social/stories`;
const auth = (jwt: string) => ({ Authorization: `Bearer ${jwt}` });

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

export const cmsSocialStories = {
  list: (slug: string, jwt: string, signal?: AbortSignal) =>
    requestJson<{ items: SocialStory[] }>(base(slug), { signal, headers: auth(jwt) }).catch(error => {
      if (error instanceof ClientApiError && error.status === 404) return { items: [] };
      throw error;
    }),
  markSeen: (slug: string, id: string, jwt: string) =>
    requestJson<{ storyId: string; seenByMe: boolean }>(`${base(slug)}/${encodeURIComponent(id)}/seen`, { method: 'POST', headers: auth(jwt) }),
  remove: (slug: string, id: string, jwt: string) =>
    requestJson<{ deleted: boolean }>(`${base(slug)}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: auth(jwt) }),
};
