import { afterEach, describe, expect, it, vi } from 'vitest'
import { cmsAuth } from '../src/cms/api/cms-auth-client'
import { cacheGet, cacheSet } from '../src/services/local-cache'

describe('cmsAuth cache lifecycle', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('purges persisted CMS responses after logout', async () => {
    await cacheSet('auth:private', { email: 'admin@example.test' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })))
    await cmsAuth.logout()
    expect(await cacheGet('auth:private')).toBeNull()
    expect(localStorage.getItem('cms:cache:auth:private')).toBeNull()
  })
})
