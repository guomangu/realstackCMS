import { cmsGet, cmsSend } from './client-base';
import type { TransferBundle } from '../types-parity';
const base = (slug: string) => `/api/v1/admin/sites/${slug}/transfer`;
export const cmsTransfer = {
  export: (slug: string, signal?: AbortSignal) => cmsGet<TransferBundle>(`${base(slug)}/export`, signal),
  import: (slug: string, bundle: TransferBundle, dryRun = true, strategy = 'merge') => cmsSend('POST', `${base(slug)}/import`, { bundle, dryRun, strategy }),
};
