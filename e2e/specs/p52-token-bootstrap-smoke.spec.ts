import { expect, test } from '@playwright/test'
import { issueP52Token, p52Request, responseErrorCode, revokeP52Token } from '../helpers-p52-token-api'

test('P52 scopes macro dry-run to the canonical site ID', async ({ request }) => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const slug = `p52-smoke-${suffix}`, otherSlug = `p52-outside-${suffix}`
  const siteToken = await issueP52Token(`P52 site ${suffix}`, ['site:write'])
  let siteId = '', agent: Awaited<ReturnType<typeof issueP52Token>> | undefined
  try {
    expect(siteToken.scopes).toEqual(['site:write'])
    const created = await p52Request(request, siteToken.token, '/api/v1/admin/sites', 'POST', { slug, name: `P52 ${suffix}` })
    expect(created.status()).toBe(201)
    siteId = (await created.json() as { id: string }).id
    expect(siteId).toBeTruthy()
    await revokeP52Token(siteToken.id)
    expect((await p52Request(request, siteToken.token, `/api/v1/admin/sites/${slug}`, 'PATCH', { name: `P52 ${suffix}` })).status()).toBe(401)

    agent = await issueP52Token(`P52 blueprint ${suffix}`, ['ai:read', 'blueprint:apply'], [siteId])
    expect(agent.allowedSiteIds).toEqual([siteId])
    for (const endpoint of ['/api/v1/ai/capabilities?siteSlug=', '/api/v1/ai/snapshots?siteSlug=']) {
      expect((await p52Request(request, agent.token, `${endpoint}${slug}`)).status()).toBe(200)
      const outside = await p52Request(request, agent.token, `${endpoint}${otherSlug}`)
      expect(outside.status()).toBe(403)
      expect(await responseErrorCode(outside)).toBe('SITE_NOT_ALLOWED')
    }
    const macro = { dryRun: true, site: { slug, name: `P52 ${suffix}` }, recipes: ['social-community'] }
    const allowed = await p52Request(request, agent.token, '/api/v1/ai/blueprint/macro', 'POST', macro, { 'Idempotency-Key': slug })
    expect(allowed.status()).toBe(200)
    const denied = await p52Request(request, agent.token, '/api/v1/ai/blueprint/macro', 'POST', {
      dryRun: true, site: { slug: otherSlug, name: `Outside ${suffix}` }, recipes: ['social-community'],
    }, { 'Idempotency-Key': otherSlug })
    expect(denied.status()).toBe(403)
    expect(await responseErrorCode(denied)).toBe('SITE_NOT_ALLOWED')
  } finally {
    if (agent) await revokeP52Token(agent.id)
    if (siteId && process.env.P52_RETAIN_DEMO !== '1') {
      const cleanup = await issueP52Token(`P52 cleanup ${suffix}`, ['site:write'])
      try { expect((await p52Request(request, cleanup.token, `/api/v1/admin/sites/${slug}`, 'DELETE')).status()).toBe(200) }
      finally { await revokeP52Token(cleanup.id) }
    }
  }
})
