import { assert, describe, it, createApp, createMemoryAuthStore, createMemoryStores, createTestHasher, createUserAuthorizer, createCompositeAuthorizer, createSession, hashToken, refreshSession, revokeByAccessToken, applyFieldRules, assertFieldsWritable, rowAllowed, createOidcState, verifyOidcState, buildAuthorizationUrl, OidcDiscovery, createMemoryRateLimiter, ApiError, buildApp, post } from './cms-auth-users.support.js'
describe('auth utilisateurs (register/login/refresh/logout)', () => {
  it('premier compte = admin, suivants sur invitation ; login faux mot de passe = 401', async () => {
    const { app } = buildApp()
    const r1 = await post(app, '/api/v1/auth/register', { email: 'a@x.ch', displayName: 'A', password: 'supersecret1' })
    assert.equal(r1.status, 201)
    const admin = (await r1.json()) as { user: { roleSlug: string }; tokens: { accessToken: string } }
    assert.equal(admin.user.roleSlug, 'admin')

    const noInvite = await post(app, '/api/v1/auth/register', { email: 'b@x.ch', displayName: 'B', password: 'supersecret1' })
    assert.equal(noInvite.status, 403)

    // invitation admin -> register ok
    const inv = await post(app, '/api/v1/admin/invitations', { email: 'b@x.ch', roleSlug: 'editor' }, { authorization: 'Bearer ' + admin.tokens.accessToken })
    assert.equal(inv.status, 201)
    const { token } = (await inv.json()) as { token: string }
    const r2 = await post(app, '/api/v1/auth/register', { email: 'b@x.ch', displayName: 'B', password: 'supersecret1', invitationToken: token })
    assert.equal(r2.status, 201)
    assert.equal(((await r2.json()) as { user: { roleSlug: string } }).user.roleSlug, 'editor')

    const bad = await post(app, '/api/v1/auth/login', { email: 'a@x.ch', password: 'wrong-password' })
    assert.equal(bad.status, 401)
    const ok = await post(app, '/api/v1/auth/login', { email: 'a@x.ch', password: 'supersecret1' })
    assert.equal(ok.status, 200)
    const login = (await ok.json()) as { accessToken: string; refreshToken: string }
    assert.match(login.accessToken, /^rsk_acc_/)
    assert.match(login.refreshToken, /^rsk_ref_/)
    assert.ok((ok.headers.get('set-cookie') ?? '').includes('rsk_access='))
    assert.ok((ok.headers.get('set-cookie') ?? '').includes('HttpOnly'))
  })

  it('status public (inscription du 1er admin) + session tolérante sans cookie', async () => {
    const { app } = buildApp()

    const before = await app.request('/api/v1/auth/status')
    assert.equal(before.status, 200)
    assert.deepEqual(await before.json(), { hasUsers: false, registrationOpen: true, bootstrapTokenRequired: false, oidcConfigured: false })

    const anon = await app.request('/api/v1/auth/session')
    assert.equal(anon.status, 200)
    assert.deepEqual(await anon.json(), { authenticated: false, user: null })

    const created = await post(app, '/api/v1/auth/register', { email: 'first@x.ch', displayName: 'First', password: 'supersecret1' })
    assert.equal(created.status, 201)
    const { tokens } = (await created.json()) as { tokens: { accessToken: string } }

    const after = await app.request('/api/v1/auth/status')
    assert.deepEqual(await after.json(), { hasUsers: true, registrationOpen: false, bootstrapTokenRequired: false, oidcConfigured: false })

    const authed = await app.request('/api/v1/auth/session', { headers: { authorization: 'Bearer ' + tokens.accessToken } })
    assert.equal(authed.status, 200)
    const body = (await authed.json()) as { authenticated: boolean; user: { email: string } }
    assert.equal(body.authenticated, true)
    assert.equal(body.user.email, 'first@x.ch')
  })

  it('refresh rotatif : ancien refresh réutilisé = session révoquée (détection vol)', async () => {
    const { users, hasher } = buildApp()
    const user = await users.createUser({ email: 'c@x.ch', displayName: 'C', passwordHash: await hasher.hash('supersecret1'), roleSlug: 'editor' })
    const s1 = await createSession(users, user.id)
    const r1 = await refreshSession(users, s1.refreshToken)
    assert.ok(r1)
    assert.notEqual(r1!.accessToken, s1.accessToken)
    const reuse = await refreshSession(users, s1.refreshToken) // ancien refresh après rotation
    assert.equal(reuse, null)
  })

  it('logout révoque la session (me -> 401 ensuite)', async () => {
    const { app, users, hasher } = buildApp()
    await post(app, '/api/v1/auth/register', { email: 'd@x.ch', displayName: 'D', password: 'supersecret1' })
    const login = await post(app, '/api/v1/auth/login', { email: 'd@x.ch', password: 'supersecret1' })
    const { accessToken } = (await login.json()) as { accessToken: string }
    const me1 = await app.request('/api/v1/auth/me', { headers: { authorization: `Bearer ${accessToken}` } })
    assert.equal(me1.status, 200)
    const out = await post(app, '/api/v1/auth/logout', {}, { authorization: `Bearer ${accessToken}` })
    assert.equal(out.status, 200)
    const me2 = await app.request('/api/v1/auth/me', { headers: { authorization: `Bearer ${accessToken}` } })
    assert.equal(me2.status, 401)
    void users
    void hasher
  })
})
