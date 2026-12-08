import { cmsGet, cmsSend } from './client-base';
const root = (slug: string) => `/api/v1/admin/sites/${encodeURIComponent(slug)}/analytics/funnels`;
export type ComputedFunnel = { id: string; name: string; steps: string[]; counts?: number[]; conversionRate?: number };
export const cmsComputedFunnels = {
  list: (slug: string) => cmsGet<{ items: ComputedFunnel[] }>(root(slug)),
  create: (slug: string, body: { name: string; steps: string[] }) => cmsSend<ComputedFunnel>('POST', root(slug), body),
};
