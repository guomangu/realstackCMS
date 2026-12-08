import { cmsGet, cmsSend } from './client-base';
const enc = encodeURIComponent;
export type AnalyticsSummary = { views?: number; visitors?: number; events?: number; buckets?: { label: string; views: number }[]; topPages?: { label: string; count: number }[]; referrers?: { label: string; count: number }[]; campaigns?: { label: string; count: number }[]; conversions?: { label: string; count: number }[]; funnels?: { label: string; count: number }[] };
export function collectAnalyticsEvent(siteSlug: string, payload: Record<string, unknown>) { return cmsSend<unknown>('POST', `/api/v1/render/${enc(siteSlug)}/collect`, payload); }
export function getPublicPopularPages(siteSlug: string, limit = 5) { return cmsGet<{ items?: { path: string; views: number }[] }>(`/api/v1/render/${enc(siteSlug)}/popular-pages?limit=${limit}`); }
export function getAdminAnalyticsSummary(siteSlug: string, range = '7d') { return cmsGet<AnalyticsSummary>(`/api/v1/admin/sites/${enc(siteSlug)}/analytics/summary?range=${enc(range)}`); }
export function exportAdminAnalyticsUrl(siteSlug: string, range = '7d', format = 'csv') { return `/api/v1/admin/sites/${enc(siteSlug)}/analytics/export?range=${enc(range)}&format=${enc(format)}`; }
