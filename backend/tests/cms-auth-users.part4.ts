import { assert, describe, it, createApp, createMemoryAuthStore, createMemoryStores, createTestHasher, createUserAuthorizer, createCompositeAuthorizer, createSession, hashToken, refreshSession, revokeByAccessToken, applyFieldRules, assertFieldsWritable, rowAllowed, createOidcState, verifyOidcState, buildAuthorizationUrl, OidcDiscovery, createMemoryRateLimiter, ApiError, buildApp, post } from './cms-auth-users.support.js'
describe('rate limiter auth', () => {
  it('bloque au-delà du max sur la fenêtre', async () => {
    const rl = createMemoryRateLimiter({ windowMs: 1000, max: 2 })
    assert.equal((await rl.check('ip')).allowed, true)
    assert.equal((await rl.check('ip')).allowed, true)
    const third = await rl.check('ip')
    assert.equal(third.allowed, false)
    assert.equal(third.remaining, 0)
    assert.equal(third.retryAfterSec >= 1, true)
    assert.equal((await rl.check('autre')).allowed, true)
  })
})
