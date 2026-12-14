import { afterEach, describe, expect, it, vi } from 'vitest';
import { cmsSocialStories, resolveSocialStoryMediaUrl } from '../src/cms/api/cms-social-stories-client';
afterEach(() => vi.unstubAllGlobals());
describe('CMS social stories client', () => {
  it('resolves only the signed story-scoped media route, never the permanent CMS media route', () => {
    const url = resolveSocialStoryMediaUrl('photo site', 'story/1', '/api/v1/public/photo%20site/social/stories/story%2F1/media?sig=signed');
    expect(url).toContain('/api/v1/public/photo%20site/social/stories/story%2F1/media?sig=signed');
    expect(url).not.toContain('/api/v1/media/');
    expect(resolveSocialStoryMediaUrl('photo site', 'story/1', '/api/v1/media/permanent-key')).toBeUndefined();
    expect(resolveSocialStoryMediaUrl('photo site', 'story/1', 'https://cdn.example/story.jpg')).toBeUndefined();
  });
  it('uses the site public routes and visitor bearer for list, seen and owner delete', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [] }) });
    vi.stubGlobal('fetch', fetch);
    await cmsSocialStories.list('photo site', 'visitor');
    await cmsSocialStories.markSeen('photo site', 'story/1', 'visitor');
    await cmsSocialStories.remove('photo site', 'story/1', 'visitor');
    const calls = fetch.mock.calls as unknown as [string, RequestInit][];
    expect(new URL(calls[0][0], 'http://localhost').pathname).toBe('/api/v1/public/photo%20site/social/stories');
    expect(new URL(calls[1][0], 'http://localhost').pathname).toBe('/api/v1/public/photo%20site/social/stories/story%2F1/seen');
    expect(new URL(calls[2][0], 'http://localhost').pathname).toBe('/api/v1/public/photo%20site/social/stories/story%2F1');
    calls.forEach(([, init]) => expect(new Headers(init.headers).get('authorization')).toBe('Bearer visitor'));
    expect(calls[1][1].method).toBe('POST');
    expect(calls[2][1].method).toBe('DELETE');
  });
  it('uploads the selected photo and caption as multipart without overriding its boundary', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ story: { id: 's1' } }) });
    vi.stubGlobal('fetch', fetch);
    const file = new File(['photo bytes'], 'story.png', { type: 'image/png' });
    await cmsSocialStories.create('photo site', 'visitor', file, '  bonjour  ');
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(new URL(url, 'http://localhost').pathname).toBe('/api/v1/public/photo%20site/social/stories');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer visitor');
    expect(new Headers(init.headers).has('content-type')).toBe(false);
    expect((init.body as FormData).get('file')).toBe(file);
    expect((init.body as FormData).get('caption')).toBe('bonjour');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
  it('treats a missing stories route as empty but preserves unauthorized responses', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ error: { code: 'NOT_FOUND' } }) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: { code: 'UNAUTHENTICATED' } }) });
    vi.stubGlobal('fetch', fetch);
    expect(await cmsSocialStories.list('photos', 'visitor')).toEqual({ items: [] });
    await expect(cmsSocialStories.list('photos', 'visitor')).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
