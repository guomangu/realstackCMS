import type { CmsComponent, CmsEntityType, CmsRelease, CmsReleaseItem, CmsSite } from '../types';
import { cmsGet, cmsSend } from './client-base';

/** Client d'administration : /api/v1/admin/sites* (schemas, pr\u00e9sentation, tokens). */
export const cmsAdmin = {
  listSites(signal?: AbortSignal): Promise<{ items: CmsSite[] }> {
    return cmsGet('/api/v1/admin/sites', signal);
  },
  createSite(body: Record<string, unknown>, signal?: AbortSignal): Promise<CmsSite> {
    return cmsSend('POST', '/api/v1/admin/sites', body, signal);
  },
  getSite(siteSlug: string, signal?: AbortSignal): Promise<CmsSite> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}`, signal);
  },
  patchSite(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<CmsSite> {
    return cmsSend('PATCH', `/api/v1/admin/sites/${siteSlug}`, body, signal);
  },
  listEntityTypes(siteSlug: string, signal?: AbortSignal): Promise<{ items: CmsEntityType[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/entity-types`, signal);
  },
  createEntityType(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<CmsEntityType> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/entity-types`, body, signal);
  },
  addField(siteSlug: string, entityUid: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/entity-types/${entityUid}/fields`, body, signal);
  },
  listCards(siteSlug: string, signal?: AbortSignal): Promise<{ items: unknown[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/card-templates`, signal);
  },
  createCard(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/card-templates`, body, signal);
  },
  listViews(siteSlug: string, signal?: AbortSignal): Promise<{ items: unknown[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/views`, signal);
  },
  createView(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/views`, body, signal);
  },
  deleteView(siteSlug: string, viewUid: string, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('DELETE', `/api/v1/admin/sites/${siteSlug}/views/${viewUid}`, undefined, signal);
  },
  listPages(siteSlug: string, signal?: AbortSignal): Promise<{ items: unknown[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/pages`, signal);
  },
  createPage(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/pages`, body, signal);
  },
  listTokens(signal?: AbortSignal): Promise<{ items: unknown[] }> {
    return cmsGet('/api/v1/admin/tokens', signal);
  },
  createToken(body: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', '/api/v1/admin/tokens', body, signal);
  },
  listComponents(siteSlug: string, signal?: AbortSignal): Promise<{ items: CmsComponent[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/components`, signal);
  },
  createComponent(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<CmsComponent> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/components`, body, signal);
  },
  deleteComponent(siteSlug: string, uid: string, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('DELETE', `/api/v1/admin/sites/${siteSlug}/components/${uid}`, undefined, signal);
  },
  listReleases(siteSlug: string, signal?: AbortSignal): Promise<{ items: CmsRelease[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/releases`, signal);
  },
  createRelease(siteSlug: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<CmsRelease> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/releases`, body, signal);
  },
  getRelease(siteSlug: string, id: string, signal?: AbortSignal): Promise<{ release: CmsRelease; items: CmsReleaseItem[] }> {
    return cmsGet(`/api/v1/admin/sites/${siteSlug}/releases/${id}`, signal);
  },
  addReleaseItem(siteSlug: string, id: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<CmsReleaseItem> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/releases/${id}/items`, body, signal);
  },
  publishRelease(siteSlug: string, id: string, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/releases/${id}/publish`, {}, signal);
  },
  rollbackRelease(siteSlug: string, id: string, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/releases/${id}/rollback`, {}, signal);
  },
  scheduleRelease(siteSlug: string, id: string, scheduledAt: string, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('POST', `/api/v1/admin/sites/${siteSlug}/releases/${id}/schedule`, { scheduledAt }, signal);
  },
  deleteRelease(siteSlug: string, id: string, signal?: AbortSignal): Promise<unknown> {
    return cmsSend('DELETE', `/api/v1/admin/sites/${siteSlug}/releases/${id}`, undefined, signal);
  },
};
