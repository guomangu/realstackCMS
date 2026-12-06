import { cmsGet, cmsSend } from './client-base';
import type { EmailConfig } from '../types-parity';
export const cmsEmail = {
  getConfig: (signal?: AbortSignal) => cmsGet<EmailConfig>('/api/v1/admin/email/config', signal),
  setConfig: (config: Partial<EmailConfig>) => cmsSend('PUT', '/api/v1/admin/email/config', config),
  test: (to: string) => cmsSend('POST', '/api/v1/admin/email/test', { to }),
};
