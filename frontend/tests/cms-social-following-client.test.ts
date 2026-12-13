import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_EXPIRED_EVENT } from '../src/cms/api/client-base';
import { cmsSocialInteractions } from '../src/cms/api/cms-social-interactions-client';

afterEach(() => vi.unstubAllGlobals());
describe('visitor following feed client', () => {
  it('keeps visitor 401 local without trying admin refresh or global expiry event', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 'AUTH_REQUIRED', message: 'Visitor expired' } }), { status: 401 }));
    const expired = vi.fn(); vi.stubGlobal('fetch', fetchMock); window.addEventListener(SESSION_EXPIRED_EVENT, expired);
    try {
      await expect(cmsSocialInteractions.followingFeed('photo', 'post', 'visitor-jwt')).rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/v1\/public\/photo\/social\/following\/post$/);
      expect(expired).not.toHaveBeenCalled();
    } finally { window.removeEventListener(SESSION_EXPIRED_EVENT, expired); }
  });
});
