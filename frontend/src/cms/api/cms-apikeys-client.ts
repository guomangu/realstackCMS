import { cmsGet, cmsSend } from './client-base';

const e = encodeURIComponent;
const p = (path: string) => `/api/v1/${path}`;
type ApiKeyResponse = { id: string; name: string; keyPrefix?: string; revoked?: boolean; createdAt?: string };
export type ApiKey = { id: string; name: string; prefix: string; revoked: boolean; createdAt?: string };
export type ApiKeyUsage = { id: string; usage: Record<string, number>; quota: number | null; periodMonth?: string };
const normalize = (key: ApiKeyResponse): ApiKey => ({ id: key.id, name: key.name, prefix: key.keyPrefix ?? '', revoked: key.revoked ?? false, createdAt: key.createdAt });

export const listAdminApiKeys = async (site: string) => {
  const result = await cmsGet<{ items: ApiKeyResponse[] }>(p(`admin/sites/${e(site)}/api-keys`));
  return { items: (result.items ?? []).map(normalize) };
};
export const createAdminApiKey = async (site: string, body: { name: string; scopes: string[] }) => {
  const result = await cmsSend<{ key: ApiKeyResponse; secret: string }>('POST', p(`admin/sites/${e(site)}/api-keys`), body);
  return { key: normalize(result.key), secret: result.secret };
};
export const revokeAdminApiKey = (site: string, id: string) =>
  cmsSend<{ revoked: boolean }>('DELETE', p(`admin/sites/${e(site)}/api-keys/${e(id)}`));
export const getAdminApiUsage = (site: string) =>
  cmsGet<{ usage: Record<string, number> }>(p(`admin/sites/${e(site)}/usage`));
export const getAdminApiKeyUsage = (site: string, id: string) =>
  cmsGet<ApiKeyUsage>(p(`admin/sites/${e(site)}/api-keys/${e(id)}/usage`));
export const setAdminApiKeyQuota = (site: string, id: string, quota: number | null) =>
  cmsSend<unknown>('PATCH', p(`admin/sites/${e(site)}/api-keys/${e(id)}/quota`), { quota });
