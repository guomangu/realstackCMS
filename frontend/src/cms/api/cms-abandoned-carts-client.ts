import { cmsGet, cmsSend } from './client-base';
const root = (siteSlug: string) => `/api/v1/admin/sites/${encodeURIComponent(siteSlug)}/commerce/abandoned-carts`;
export type AbandonedCart = { id: string; email?: string; updatedAt?: string; totalCents?: number; items?: number };
export const listAdminAbandonedCarts = (siteSlug: string) => cmsGet<{ items: AbandonedCart[] }>(root(siteSlug));
export const recoverAdminAbandonedCart = (siteSlug: string, id: string) => cmsSend<unknown>('POST', `${root(siteSlug)}/${encodeURIComponent(id)}/recover`, {});
