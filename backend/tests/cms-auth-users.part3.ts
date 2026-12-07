import { assert, describe, it, createApp, createMemoryAuthStore, createMemoryStores, createTestHasher, createUserAuthorizer, createCompositeAuthorizer, createSession, hashToken, refreshSession, revokeByAccessToken, applyFieldRules, assertFieldsWritable, rowAllowed, createOidcState, verifyOidcState, buildAuthorizationUrl, OidcDiscovery, createMemoryRateLimiter, ApiError, buildApp, post } from './cms-auth-users.support.js'
describe('OIDC (state signé + URL d\u2019autorisation)', () => {
  it('state HMAC vérifié/expiré/invalide + authorization URL conforme', () => {
    const now = 1_800_000_000_000
    const state = createOidcState('secret', 600, now)
    assert.ok(verifyOidcState(state, 'secret', now + 1000))
    assert.equal(verifyOidcState(state, 'secret', now + 700_000), false)
    assert.equal(verifyOidcState(state, 'autre', now), false)
    assert.equal(verifyOidcState('bidon', 'secret', now), false)
    const doc: OidcDiscovery = { authorization_endpoint: 'https://idp.example.com/authorize', token_endpoint: 'https://idp.example.com/token', userinfo_endpoint: 'https://idp.example.com/userinfo' }
    const url = buildAuthorizationUrl(doc, { issuer: 'https://idp.example.com', clientId: 'cid', clientSecret: 'cs', redirectUri: 'https://app/cb' }, state)
    const u = new URL(url)
    assert.equal(u.searchParams.get('client_id'), 'cid')
    assert.equal(u.searchParams.get('response_type'), 'code')
    assert.equal(u.searchParams.get('state'), state)
    assert.ok(u.searchParams.get('scope')?.includes('openid'))
  })

  it('login OIDC sans config = 501', async () => {
    const { app } = buildApp()
    const res = await app.request('/api/v1/auth/oidc/login')
    assert.equal(res.status, 501)
  })
})
