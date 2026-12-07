import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { craftCommand } from '../src/commands/craft.mjs'

test('craft loads drafts with encoded site and document id', async () => {
  let path
  const client = { get: async (value) => { path = value; return [] } }
  await craftCommand({ client, sub: 'drafts', args: ['site name', 'doc/1'] })
  assert.equal(path, '/craft/site%20name/drafts?documentId=doc%2F1')
})
test('craft loads index views with encoded entity uid', async () => {
  let path
  const client = { get: async (value) => { path = value; return [] } }
  await craftCommand({ client, sub: 'index-views', args: ['site', 'blog/post'] })
  assert.equal(path, '/craft/site/index-views?entityUid=blog%2Fpost')
})
test('craft rejects missing arguments and unknown commands', async () => {
  await assert.rejects(() => craftCommand({ client: {}, sub: 'drafts' }), /siteSlug/)
  await assert.rejects(() => craftCommand({ client: {}, sub: 'drafts', args: ['site'] }), /documentId/)
  await assert.rejects(() => craftCommand({ client: {}, sub: 'index-views', args: ['site'] }), /entityUid/)
  await assert.rejects(() => craftCommand({ client: {}, sub: 'unknown', args: ['site'] }), /Unknown craft/)
})
