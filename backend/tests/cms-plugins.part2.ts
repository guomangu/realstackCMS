import { assert, describe, it, createApp, ApiError, allowAllAuthorizer, Authorizer, CmsContext, createEventBus, parseEnabledPlugins, loadEnabledPlugins, collectStudioSlots, collectPluginMcpTools, collectPluginWorkers, formsPlugin, createMemoryFormStore, submitForm, createIpRateLimiter, validateSubmission, handleMcpRequest, createMemoryStores, createMemoryAiStores, fakeCtx } from './cms-plugins.support.js'
describe('Phase 4 lot 4.3 — plugin forms (D12) : service anti-spam', () => {
  it('validation, honeypot, rate-limit, soumission valide + événement', async () => {
    const { cms, events } = fakeCtx()
    const store = createMemoryFormStore()
    const emitted: string[] = []
    events.on('form.submitted', (e) => void emitted.push(e.type))
    const enqueued: unknown[] = []
    const deps = { store, events, enqueue: async (q: string, n: string, p: unknown) => void enqueued.push({ q, n, p }) }
    const site = await cms.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr'] })
    await store.upsertForm({ siteId: site.id, uid: 'contact', name: 'Contact', fields: [{ name: 'email', label: 'Email', type: 'email', required: true }] })
    const form = (await store.findFormByUid(site.id, 'contact'))!
    assert.deepEqual(validateSubmission(form, { email: 'bad' }), ['Email invalide : email'])
    assert.deepEqual(validateSubmission(form, {}), ['Champ requis : email'])

    const spam = await submitForm(deps, { siteId: site.id, formUid: 'contact', data: { email: 'a@b.co', website: 'http://spam' }, ip: '1.1.1.1' })
    assert.equal(spam.status, 'spam')
    assert.equal(spam.ok, true, 'le honeypot renvoie ok (anti-énumération)')
    assert.equal((await store.listSubmissions(site.id)).every((s) => s.status === 'spam'), true)

    const invalid = await submitForm(deps, { siteId: site.id, formUid: 'contact', data: { email: 'bad' }, ip: '2.2.2.2' })
    assert.equal(invalid.status, 'invalid')
    assert.ok(invalid.errors!.length > 0)

    const ok = await submitForm(deps, { siteId: site.id, formUid: 'contact', data: { email: 'a@b.co' }, ip: '3.3.3.3' })
    assert.equal(ok.status, 'received')
    assert.equal(emitted.length, 1)
    assert.equal(enqueued.length, 1)

    const limiter = createIpRateLimiter(2, 60_000)
    assert.equal(limiter.check('9.9.9.9'), true)
    assert.equal(limiter.check('9.9.9.9'), true)
    assert.equal(limiter.check('9.9.9.9'), false)
    await assert.rejects(submitForm(deps, { siteId: site.id, formUid: 'contact', data: { email: 'a@b.co' }, ip: '9.9.9.9' }, limiter), (e: unknown) => e instanceof ApiError && e.status === 429)
    await assert.rejects(submitForm(deps, { siteId: site.id, formUid: 'inconnu', data: {}, ip: null }), (e: unknown) => e instanceof ApiError && e.status === 404)
  })
})
