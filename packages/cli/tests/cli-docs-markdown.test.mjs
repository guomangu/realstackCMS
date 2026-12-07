import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { docsMarkdownCommand, runDocsCommand } from '../src/commands/content.mjs'

describe('docs markdown export', () => {
  it('fetches markdown text from the encoded route', async () => {
    let path
    assert.equal(await docsMarkdownCommand({ client: { getText: async (value) => { path = value; return '# Hi' } }, siteSlug: 'demo site', entityUid: 'wiki/page', slug: 'hello world' }), '# Hi')
    assert.equal(path, '/api/v1/render/demo%20site/markdown/wiki%2Fpage/hello%20world')
  })
  it('falls back to JSON client and dispatches markdown command', async () => {
    let path
    assert.deepEqual(await runDocsCommand({ client: { get: async (value) => { path = value; return { markdown: true } } }, sub: 'markdown', args: ['demo', 'post', 'hello'] }), { markdown: true })
    assert.equal(path, '/api/v1/render/demo/markdown/post/hello')
  })
})
