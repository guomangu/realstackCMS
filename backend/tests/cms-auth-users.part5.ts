import { assert, describe, it, createApp, createMemoryAuthStore, createMemoryStores, createTestHasher, createUserAuthorizer, createCompositeAuthorizer, createSession, hashToken, refreshSession, revokeByAccessToken, applyFieldRules, assertFieldsWritable, rowAllowed, createOidcState, verifyOidcState, buildAuthorizationUrl, OidcDiscovery, createMemoryRateLimiter, ApiError, buildApp, post } from './cms-auth-users.support.js'
describe('hashToken / sessions (unitaire)', () => {
  it('hash sha256 stable + révocation par access token', async () => {
    const { users, hasher } = buildApp()
    const user = await users.createUser({ email: 'g@x.ch', displayName: 'G', passwordHash: await hasher.hash('supersecret1') })
    const s = await createSession(users, user.id)
    assert.equal(hashToken(s.accessToken).length, 64)
    await revokeByAccessToken(users, s.accessToken)
    const found = await users.findSessionByAccessHash(hashToken(s.accessToken))
    assert.ok(found?.revokedAt)
  })
})
