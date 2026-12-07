import { cmsGet, cmsSend } from './client-base';
import type { EndUser, EndUserRole } from '../types-parity';
const base = (slug: string) => `/api/v1/admin/sites/${slug}`;
export const cmsEndUsers = {
  listRoles: (slug: string, signal?: AbortSignal) => cmsGet<{ items: EndUserRole[] }>(`${base(slug)}/end-user-roles`, signal),
  saveRole: (slug: string, body: Partial<EndUserRole>) => cmsSend('POST', `${base(slug)}/end-user-roles`, body),
  deleteRole: (slug: string, id: string) => cmsSend('DELETE', `${base(slug)}/end-user-roles/${id}`),
  list: (slug: string, signal?: AbortSignal) => cmsGet<{ items: EndUser[] }>(`${base(slug)}/end-users`, signal),
  create: (slug: string, body: Partial<EndUser>) => cmsSend('POST', `${base(slug)}/end-users`, body),
  patch: (slug: string, id: string, body: Partial<EndUser>) => cmsSend('PATCH', `${base(slug)}/end-users/${id}`, body),
  assignRole: (slug: string, userId: string, roleSlug: string) => cmsSend<EndUser>('PATCH', `${base(slug)}/end-users/${encodeURIComponent(userId)}/role`, { roleSlug }),
  delete: (slug: string, id: string) => cmsSend('DELETE', `${base(slug)}/end-users/${id}`),
};
