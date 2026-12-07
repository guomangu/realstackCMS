import { cmsGet, cmsSend } from './client-base';
import type { SiteThemeConfig } from '../types-base';
const path = (siteSlug: string) => `/api/v1/admin/sites/${siteSlug}/theme`;
export const cmsTheme = {
  get: (siteSlug: string, signal?: AbortSignal): Promise<SiteThemeConfig> => cmsGet(path(siteSlug), signal),
  update: (siteSlug: string, patch: Partial<SiteThemeConfig>, signal?: AbortSignal): Promise<SiteThemeConfig> => cmsSend('PATCH', path(siteSlug), patch, signal),
};
