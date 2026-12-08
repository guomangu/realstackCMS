import { cmsGet, cmsSend } from './client-base';
const root = (slug: string) => `/api/v1/admin/sites/${encodeURIComponent(slug)}/api-collections`;
export type ApiCollection = { id: string; name: string; description?: string; requests?: { name: string; method: string; path: string; body?: string }[] };
export const cmsApiCollections = {
  list: (slug: string) => cmsGet<{ items: ApiCollection[] }>(root(slug)),
  create: (slug: string, body: { name: string; description?: string }) => cmsSend<ApiCollection>('POST', root(slug), body),
  update: (slug: string, id: string, body: Partial<ApiCollection>) => cmsSend<ApiCollection>('PUT', `${root(slug)}/${encodeURIComponent(id)}`, body),
  remove: (slug: string, id: string) => cmsSend<unknown>('DELETE', `${root(slug)}/${encodeURIComponent(id)}`),
};
