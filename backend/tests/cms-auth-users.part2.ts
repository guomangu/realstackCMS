import { assert, describe, it, createApp, createMemoryAuthStore, createMemoryStores, createTestHasher, createUserAuthorizer, createCompositeAuthorizer, createSession, hashToken, refreshSession, revokeByAccessToken, applyFieldRules, assertFieldsWritable, rowAllowed, createOidcState, verifyOidcState, buildAuthorizationUrl, OidcDiscovery, createMemoryRateLimiter, ApiError, buildApp, post } from './cms-auth-users.support.js'
describe('RBAC ligne/champ', () => {
  it('field rules : masque en lecture, bloque en écriture (403 FIELD_FORBIDDEN)', () => {
    const rules = { deny: ['price', 'internal_notes'] }
    const doc = { id: 'd1', data: { title: 'T', price: 10, internal_notes: 'x' } }
    const masked = applyFieldRules(doc, rules)
    assert.deepEqual(masked.data, { title: 'T' })
    assertFieldsWritable(['title'], rules)
    assert.throws(() => assertFieldsWritable(['price'], rules), (e: unknown) => e instanceof ApiError && e.code === 'FIELD_FORBIDDEN')
    const allowRules = { allow: ['title'] }
    assert.deepEqual(applyFieldRules(doc, allowRules).data, { title: 'T' })
  })

  it('row rules : ownOnly filtre les documents des autres auteurs', () => {
    const rules = { ownOnly: true }
    assert.equal(rowAllowed({ authorId: 'u1', status: 'draft' }, rules, 'u1'), true)
    assert.equal(rowAllowed({ authorId: 'u2', status: 'draft' }, rules, 'u1'), false)
    const statusRules = { allowedStatuses: ['published'] }
    assert.equal(rowAllowed({ authorId: 'u2', status: 'published' }, statusRules, 'u1'), true)
    assert.equal(rowAllowed({ authorId: 'u2', status: 'draft' }, statusRules, 'u1'), false)
  })

  it('user authorizer : session valide + scopes du rôle ; membre de site attache rowRules/fieldRules', async () => {
    const { users, sites, hasher } = buildApp()
    await sites.create({ slug: 'demo', name: 'Démo' })
    const site = (await sites.findBySlug('demo'))!
    const user = await users.createUser({ email: 'e@x.ch', displayName: 'E', passwordHash: await hasher.hash('supersecret1'), roleSlug: 'editor' })
    await users.upsertMember({ userId: user.id, siteId: site.id, roleSlug: 'editor', rowRules: { ownOnly: true }, fieldRules: { deny: ['price'] } })
    const session = await createSession(users, user.id)

    const app = createApp({}) // contexte de requête factice via app.request
    const req = await app.request('/x', { headers: { authorization: `Bearer ${session.accessToken}`, 'x-site-slug': 'demo' } })
    void req
    const auth = createUserAuthorizer({ users, sites })
    // simule un Context minimal via app.request sur une route test
    const probe = createApp({})
    let actor: Awaited<ReturnType<typeof auth.authorize>> | null = null
    probe.get('/probe', async (c) => {
      actor = await auth.authorize(c, 'content:write')
      return c.json({ ok: true })
    })
    await probe.request('/probe', { headers: { authorization: `Bearer ${session.accessToken}`, 'x-site-slug': 'demo' } })
    assert.ok(actor)
    assert.equal(actor!.type, 'user')
    assert.deepEqual(actor!.rowRules, { ownOnly: true })
    assert.deepEqual(actor!.fieldRules, { deny: ['price'] })

    // scope non couvert par le rôle -> 403
    const probe2 = createApp({})
    probe2.get('/probe', async (c) => {
      try {
        await auth.authorize(c, 'blueprint:apply')
        return c.json({ ok: true })
      } catch (e) {
        return c.json({ code: (e as ApiError).code }, 403)
      }
    })
    const res2 = await probe2.request('/probe', { headers: { authorization: `Bearer ${session.accessToken}` } })
    assert.equal(res2.status, 403)
  })

  it('authorizer composite : token API d\u2019abord, session ensuite', async () => {
    const { users, hasher } = buildApp()
    const user = await users.createUser({ email: 'f@x.ch', displayName: 'F', passwordHash: await hasher.hash('supersecret1'), roleSlug: 'viewer' })
    const session = await createSession(users, user.id)
    void hasher
    const userAuth = createUserAuthorizer({ users })
    const composite = createCompositeAuthorizer([
      { authorize: async () => { throw new ApiError(401, 'UNAUTHORIZED', 'pas de token') } },
      userAuth,
    ])
    const probe = createApp({})
    probe.get('/p', async (c) => c.json(await composite.authorize(c, 'content:read')))
    const res = await probe.request('/p', { headers: { authorization: `Bearer ${session.accessToken}` } })
    assert.equal(res.status, 200)
    const res401 = await probe.request('/p', {})
    assert.equal(res401.status, 401)
  })
})
