import { cmsGet, cmsSend } from './client-base';
import type { TransferBundle } from '../types-parity';
const base = (slug: string) => `/api/v1/admin/sites/${slug}/transfer`;
export const cmsTransfer = {
  clone: (srcSlug: string, body: { slug: string; name?: string; includeContent?: boolean }) => cmsSend<{ site: { id: string; slug: string; name: string }; clonedFrom: string; counts: Record<string, number> }>('POST', `/api/v1/admin/sites/${encodeURIComponent(srcSlug)}/clone`, body),
  export: (slug: string, signal?: AbortSignal) => cmsGet<TransferBundle>(`${base(slug)}/export`, signal),
  import: (slug: string, bundle: TransferBundle, dryRun = true, strategy = 'merge') => cmsSend('POST', `${base(slug)}/import`, { bundle, dryRun, strategy }),
};
