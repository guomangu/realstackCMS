import { assert, describe, it, createApp, ApiError, allowAllAuthorizer, Authorizer, CmsContext, createEventBus, parseEnabledPlugins, loadEnabledPlugins, collectStudioSlots, collectPluginMcpTools, collectPluginWorkers, formsPlugin, createMemoryFormStore, submitForm, createIpRateLimiter, validateSubmission, handleMcpRequest, createMemoryStores, createMemoryAiStores, fakeCtx } from './cms-plugins.support.js'
describe('Phase 4 lot 4.3 — registre de plugins (D15)', () => {
  it('parseEnabledPlugins + loadEnabledPlugins : builtin forms, inconnu rejeté, path: chargé', async () => {
    assert.deepEqual(parseEnabledPlugins(' forms , path:./x.ts ,'), ['forms', 'path:./x.ts'])
    const { cms } = fakeCtx()
    const plugins = await loadEnabledPlugins('forms', { cms })
    assert.equal(plugins.length, 1)
    assert.equal(plugins[0].name, 'forms')
    await assert.rejects(loadEnabledPlugins('nope', { cms }), /Plugin inconnu/)
    const viaPath = await loadEnabledPlugins('path:./tests/fixtures/sample-plugin.ts', { cms })
    assert.equal(viaPath[0].name, 'sample')
    assert.ok(collectStudioSlots(viaPath, { cms }).some((s) => s.name === 'sample' && s.plugin === 'sample'))
  })

  it('collecteurs : slots Studio, outils MCP, workers du plugin forms', async () => {
    const { cms } = fakeCtx()
    const [plugin] = await loadEnabledPlugins('forms', { cms })
    const slots = collectStudioSlots([plugin], { cms })
    assert.ok(slots.some((s) => s.area === 'tab' && s.name === 'forms' && s.component === 'FormsTab' && s.plugin === 'forms'))
    assert.ok(slots.some((s) => s.area === 'fieldWidget' && s.name === 'form_embed'))
    const tools = collectPluginMcpTools([plugin], { cms })
    assert.deepEqual(tools.map((t) => t.name).sort(), ['cms_forms_list_submissions', 'cms_forms_submit'])
    const workers = collectPluginWorkers([plugin], { cms })
    assert.equal(workers[0].queue, 'forms-notify')
    assert.equal(workers[0].name, 'notify')
  })
})
