import { cmsGet, cmsSend } from './client-base';
const base = (siteSlug: string) => `/api/v1/public/${siteSlug}`;
const auth = (jwt: string) => ({ Authorization: `Bearer ${jwt}` });
export type PortalUser = { id: string; email: string; username?: string };
export type PortalSubmission = { id: string; formUid: string; moderationStatus?: string; data: Record<string, unknown> };
export const cmsEndUserPortal = {
  register: (siteSlug: string, body: { email: string; username: string; password: string }) => cmsSend<{ jwt: string; user: PortalUser }>('POST', `${base(siteSlug)}/auth/register`, body),
  login: (siteSlug: string, body: { email: string; password: string }) => cmsSend<{ jwt: string; user: PortalUser }>('POST', `${base(siteSlug)}/auth/login`, body),
  me: (siteSlug: string, jwt: string, signal?: AbortSignal) => cmsGet<{ user: PortalUser }>(`${base(siteSlug)}/auth/me`, signal, { headers: auth(jwt) }),
  updateMe: (siteSlug: string, jwt: string, body: { username?: string }) => cmsSend<{ user: PortalUser }>('PATCH', `${base(siteSlug)}/auth/me`, body, undefined, auth(jwt)),
  changePassword: (siteSlug: string, jwt: string, body: { currentPassword: string; newPassword: string }) => cmsSend<{ updated: boolean }>('POST', `${base(siteSlug)}/auth/password`, body, undefined, auth(jwt)),
  mySubmissions: (siteSlug: string, jwt: string, signal?: AbortSignal) => cmsGet<{ items: PortalSubmission[] }>(`${base(siteSlug)}/submissions`, signal, { headers: auth(jwt) }),
  updateMySubmission: (siteSlug: string, formUid: string, id: string, data: Record<string, unknown>, jwt: string) => cmsSend<{ ok: boolean; id: string }>('PATCH', `/api/v1/forms/${siteSlug}/${encodeURIComponent(formUid)}/submissions/${encodeURIComponent(id)}`, { data }, undefined, auth(jwt)),
};
