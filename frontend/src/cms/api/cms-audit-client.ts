import { cmsGet } from './client-base';
import type { AuditLogEntry } from '../types-parity';
const base = (slug: string) => `/api/v1/admin/sites/${slug}/audit-logs`;
export const cmsAudit = {
  list: (slug: string, params = '', signal?: AbortSignal) => cmsGet<{ items: AuditLogEntry[] }>(`${base(slug)}${params}`, signal),
  export: (slug: string, format: 'csv' | 'json' = 'csv', signal?: AbortSignal) => cmsGet<string>(`${base(slug)}/export?format=${format}`, signal),
};
