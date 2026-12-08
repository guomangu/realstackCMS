import { cmsGet } from './client-base';
export type CpSummary = { entries: number; queued: number; health: string };
export const cmsCpSummary = {
  get(siteSlug: string, signal?: AbortSignal) {
    return cmsGet<CpSummary>(`/api/v1/admin/sites/${encodeURIComponent(siteSlug)}/cp-summary`, signal);
  },
};
