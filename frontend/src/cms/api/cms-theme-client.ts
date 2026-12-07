import { cmsGet, cmsSend } from './client-base';
import type { SiteThemeConfig } from '../types-base';
const path = (siteSlug: string) => `/api/v1/admin/sites/${siteSlug}/theme`;
export const cmsTheme = {
  siteHealth: (siteSlug: string) => cmsGet<{ siteSlug: string; siteName: string; healthy: boolean; checks: { entitiesCount: number; formsCount: number; publishedPagesCount: number; draftPagesCount: number; publishedDocsCount: number; webhooksCount: number; themeMode: string; contrastRatio: number; wcagAA: boolean } }>(`/api/v1/admin/sites/${siteSlug}/health`),
  exportPreset: (siteSlug: string) => cmsGet<unknown>(`${path(siteSlug)}/export`),
  importPreset: (siteSlug: string, payload: unknown) => cmsSend<SiteThemeConfig>('POST', `${path(siteSlug)}/import`, payload),
  get: (siteSlug: string, signal?: AbortSignal): Promise<SiteThemeConfig> => cmsGet(path(siteSlug), signal),
  update: (siteSlug: string, patch: Partial<SiteThemeConfig>, signal?: AbortSignal): Promise<SiteThemeConfig> => cmsSend('PATCH', path(siteSlug), patch, signal),
};
