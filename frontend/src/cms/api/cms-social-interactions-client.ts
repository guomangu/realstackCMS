import { cmsGet, cmsSend } from './client-base';
import { requestJson } from '@/lib/api';

const encode = encodeURIComponent;
const publicBase = (siteSlug: string) => `/api/v1/public/${encode(siteSlug)}/social`;
const adminBase = (siteSlug: string) => `/api/v1/admin/sites/${encode(siteSlug)}/social/comments`;
const bearer = (jwt?: string | null): Record<string, string> => jwt ? { Authorization: `Bearer ${jwt}` } : {};

export type SocialPostState = { likes: number; likedByMe: boolean; commentsCount: number };
export type SocialProfileState = { handle: string; followerCount: number; followingCount: number; followedByMe: boolean };
export type SocialComment = {
  id: string;
  authorName: string;
  authorHandle: string;
  body: string;
  status: 'pending' | 'approved' | 'rejected';
  entityUid: string;
  documentId: string;
  createdAt: string;
};
export type FollowingPost = { id: string; documentId?: string; entityUid: string; slug: string | null; createdAt: string; data: Record<string, unknown> };

export const VISITOR_SESSION_CHANGED_EVENT = 'rs:visitor-session-changed';

export function notifyVisitorSessionChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(VISITOR_SESSION_CHANGED_EVENT));
}

export const cmsSocialInteractions = {
  followingFeed: (siteSlug: string, entityUid: string, jwt: string, signal?: AbortSignal) =>
    requestJson<{ items: FollowingPost[] }>(`${publicBase(siteSlug)}/following/${encode(entityUid)}`, { signal, headers: bearer(jwt) }),
  postState: (siteSlug: string, entityUid: string, documentId: string, jwt?: string | null) =>
    cmsGet<SocialPostState>(`${publicBase(siteSlug)}/posts/${encode(entityUid)}/${encode(documentId)}`, undefined, { headers: bearer(jwt) }),
  like: (siteSlug: string, entityUid: string, documentId: string, jwt: string) =>
    cmsSend<{ liked: boolean; likes: number; commentsCount: number }>('POST', `${publicBase(siteSlug)}/posts/${encode(entityUid)}/${encode(documentId)}/like`, undefined, undefined, bearer(jwt)),
  unlike: (siteSlug: string, entityUid: string, documentId: string, jwt: string) =>
    cmsSend<{ liked: boolean; likes: number; commentsCount: number }>('DELETE', `${publicBase(siteSlug)}/posts/${encode(entityUid)}/${encode(documentId)}/like`, undefined, undefined, bearer(jwt)),
  comments: (siteSlug: string, entityUid: string, documentId: string, jwt?: string | null) =>
    cmsGet<{ items: SocialComment[] }>(`${publicBase(siteSlug)}/posts/${encode(entityUid)}/${encode(documentId)}/comments`, undefined, { headers: bearer(jwt) }),
  addComment: (siteSlug: string, entityUid: string, documentId: string, jwt: string, body: string) =>
    cmsSend<{ comment: SocialComment; pending: true }>('POST', `${publicBase(siteSlug)}/posts/${encode(entityUid)}/${encode(documentId)}/comments`, { body }, undefined, bearer(jwt)),
  profile: (siteSlug: string, handle: string, jwt?: string | null) =>
    cmsGet<SocialProfileState>(`${publicBase(siteSlug)}/profiles/${encode(handle)}`, undefined, { headers: bearer(jwt) }),
  follow: (siteSlug: string, handle: string, jwt: string) =>
    cmsSend<{ following: boolean; followerCount: number; followingCount: number }>('POST', `${publicBase(siteSlug)}/profiles/${encode(handle)}/follow`, undefined, undefined, bearer(jwt)),
  unfollow: (siteSlug: string, handle: string, jwt: string) =>
    cmsSend<{ following: boolean; followerCount: number; followingCount: number }>('DELETE', `${publicBase(siteSlug)}/profiles/${encode(handle)}/follow`, undefined, undefined, bearer(jwt)),
  pendingComments: (siteSlug: string) =>
    cmsGet<{ items: SocialComment[] }>(`${adminBase(siteSlug)}?status=pending`),
  moderateComment: (siteSlug: string, commentId: string, status: 'approved' | 'rejected') =>
    cmsSend<{ comment: SocialComment }>('PATCH', `${adminBase(siteSlug)}/${encode(commentId)}`, { status }),
};

export function readVisitorJwt(siteSlug?: string): string | null {
  if (!siteSlug || typeof sessionStorage === 'undefined') return null;
  try { return sessionStorage.getItem(`rs:visitor-jwt:${siteSlug}`); } catch { return null; }
}
