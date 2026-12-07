import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canvasGenerateCommand, canvasValidateCommand } from '../src/commands/canvas.mjs'
import { auditLinksCommand } from '../src/commands/audit.mjs'

describe('canvas validate', () => {
  it('posts a top-level tree array using the configured site', async () => {
    let request
    const client = { post: async (path, body) => { request = { path, body }; return { valid: true } } }
    const result = await canvasValidateCommand({ client, config: { siteSlug: 'demo site' }, filePath: 'canvas.json', readFile: async (path) => { assert.equal(path, 'canvas.json'); return '[{"type":"Screen"}]' } })
    assert.deepEqual(request, { path: '/api/v1/admin/sites/demo%20site/canvas/validate', body: { tree: [{ type: 'Screen' }] } })
    assert.deepEqual(result, { valid: true })
  })
  it('accepts a tree object and explicit site; rejects malformed shape', async () => {
    let posted
    const client = { post: async (path, body) => { posted = { path, body }; return body } }
    await canvasValidateCommand({ client, config: {}, site: 'stage', filePath: 'tree.json', readFile: async () => '{"tree":[]}' })
    assert.deepEqual(posted, { path: '/api/v1/admin/sites/stage/canvas/validate', body: { tree: [] } })
    await assert.rejects(canvasValidateCommand({ client, config: {}, filePath: 'bad.json', readFile: async () => '{"items":[]}' }), /tree array/)
  })
  it('generates a canvas with prompt and optional entity UID', async () => {
    let request
    const client = { post: async (path, body) => { request = { path, body }; return { tree: [] } } }
    await canvasGenerateCommand({ client, config: {}, site: 'demo/site', prompt: 'A landing page', entityUid: 'article' })
    assert.deepEqual(request, { path: '/api/v1/admin/sites/demo%2Fsite/canvas/generate', body: { prompt: 'A landing page', entityUid: 'article' } })
  })
  it('fetches link audit data for the configured or explicit site', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await auditLinksCommand({ client, config: { siteSlug: 'configured site' } })
    await auditLinksCommand({ client, config: {}, site: 'explicit' })
    assert.deepEqual(calls, ['/api/v1/admin/sites/configured%20site/audit/links', '/api/v1/admin/sites/explicit/audit/links'])
  })
})
