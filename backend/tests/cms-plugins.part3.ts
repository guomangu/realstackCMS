import { assert, describe, it, createApp, ApiError, allowAllAuthorizer, Authorizer, CmsContext, createEventBus, parseEnabledPlugins, loadEnabledPlugins, collectStudioSlots, collectPluginMcpTools, collectPluginWorkers, formsPlugin, createMemoryFormStore, submitForm, createIpRateLimiter, validateSubmission, handleMcpRequest, createMemoryStores, createMemoryAiStores, fakeCtx } from './cms-plugins.support.js'
describe('Phase 4 lot 4.3 — routes + MCP + listing plugins (D15/D12)', () => {
  it('soumission publique 201, admin forms CRUD, /api/v1/plugins, MCP plugin tools', async () => {
    const { stores, cms } = fakeCtx()
    const store = createMemoryFormStore()
    const strict: Authorizer = {
      authorize: async (c, scope) => {
        if (c.req.header('authorization') !== 'Bearer ok') throw new ApiError(401, 'UNAUTHORIZED', 'Auth requise.')
        if (!['site:read', 'site:write', 'content:read'].includes(scope)) throw new ApiError(403, 'FORBIDDEN', 'Scope insuffisant.')
        return { type: 'user', id: 'u1', scopes: ['*'] }
      },
    }
    ;(cms as unknown as { authorizer: Authorizer }).authorizer = strict
    const plugin = formsPlugin({ cms }, store, async () => ({}))
    const app = createApp({ authorizer: strict, cms, plugins: [plugin] })
    const site = await stores.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr'] })
    void site

    const created = await app.request('/api/v1/admin/sites/demo/forms', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ok' }, body: JSON.stringify({ uid: 'contact', name: 'Contact', fields: [{ name: 'email', label: 'Email', type: 'email', required: true }] }) })
    assert.equal(created.status, 201)
    const noAuth = await app.request('/api/v1/admin/sites/demo/forms')
    assert.equal(noAuth.status, 401)

    const sub = await app.request('/api/v1/forms/demo/contact/submissions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { email: 'a@b.co' } }) })
    assert.equal(sub.status, 201)
    const subBody = (await sub.json()) as { ok: boolean; status: string }
    assert.equal(subBody.ok, true)
    assert.equal(subBody.status, 'received')
    const bad = await app.request('/api/v1/forms/demo/contact/submissions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { email: 'nope' } }) })
    assert.equal(bad.status, 400)

    const subs = await app.request('/api/v1/admin/sites/demo/forms/contact/submissions', { headers: { authorization: 'Bearer ok' } })
    assert.equal(((await subs.json()) as { items: unknown[] }).items.length, 1)

    const list = await app.request('/api/v1/plugins', { headers: { authorization: 'Bearer ok' } })
    assert.equal(list.status, 200)
    const pluginsJson = (await list.json()) as { items: { name: string }[]; slots: { name: string }[]; mcpTools: { name: string }[]; workers: { queue: string }[] }
    assert.deepEqual(pluginsJson.items.map((p) => p.name), ['forms'])
    assert.ok(pluginsJson.slots.some((s) => s.name === 'forms'))
    assert.ok(pluginsJson.mcpTools.some((t) => t.name === 'cms_forms_submit'))
    assert.ok(pluginsJson.workers.some((w) => w.queue === 'forms-notify'))

    const mcpDeps = { sites: stores.sites, plugins: [plugin], ...({} as object) } as never
    const listRes = (await handleMcpRequest(mcpDeps, { jsonrpc: '2.0', id: 1, method: 'tools/list' })) as { result: { tools: { name: string }[] } }
    assert.ok(listRes.result.tools.some((t) => t.name === 'cms_forms_submit'))
    const callRes = (await handleMcpRequest(mcpDeps, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'cms_forms_submit', arguments: { siteSlug: 'demo', formUid: 'contact', data: { email: 'x@y.zz' } } } })) as { result: { content: { text: string }[] } }
    const payload = JSON.parse(callRes.result.content[0].text) as { status: string }
    assert.equal(payload.status, 'received')
    const unknown = (await handleMcpRequest(mcpDeps, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'cms_inexistant', arguments: {} } })) as { error?: { message: string } }
    assert.ok(unknown.error)
  })
})
