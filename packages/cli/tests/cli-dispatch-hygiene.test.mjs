import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { COMMUNITY_HANDLERS, runCommunityCommand } from '../src/commands/community.mjs'
import { FORMS_HANDLERS, runFormsCommand } from '../src/commands/forms.mjs'

describe('CLI dispatch tables', () => {
  it('exposes all supported dispatch handlers', () => {
    assert.deepEqual(Object.keys(COMMUNITY_HANDLERS), ['stats', 'trending', 'contributors', 'tags', 'neighbors', 'activity', 'comments', 'summary', 'share', 'nav', 'doc-stats', 'forms'])
    assert.deepEqual(Object.keys(FORMS_HANDLERS), ['export-schema', 'import-schema', 'stats', 'pending', 'list', 'export', 'apply', 'submissions', 'moderate', 'bulk-moderate', 'export-submissions'])
  })
  it('resolves map handlers and preserves unknown-command errors', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await COMMUNITY_HANDLERS.stats({ client, siteSlug: 'demo' })
    await FORMS_HANDLERS.stats({ client, positional: ['demo', 'contact'] })
    assert.deepEqual(calls, ['/api/v1/render/demo/community-stats', '/api/v1/admin/sites/demo/forms/contact/stats'])
    await assert.rejects(runCommunityCommand({ client, sub: 'missing', args: [] }), /Unknown community command: missing/)
    await assert.rejects(runFormsCommand({ client, sub: 'missing', args: [], argValue: () => undefined }), /Unknown forms command: missing/)
  })
})
