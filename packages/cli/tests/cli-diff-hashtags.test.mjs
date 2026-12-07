import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runDocsCommand } from '../src/commands/content.mjs'
import { runSearchCommand } from '../src/commands/search.mjs'

test('search accepts site plus query or tag-only filtering', async () => {
  const calls = []
  const client = { get: async (path) => { calls.push(path); return { results: [{ title: 'Result' }] } } }
  const argValue = (args, flag) => { const index = args.indexOf(flag); return index < 0 ? undefined : args[index + 1] }
  await runSearchCommand({ client, siteArg: 'docs', rest: ['canvas guide', '--tag', 'wiki'], argValue })
  await runSearchCommand({ client, siteArg: 'docs', rest: ['--tag', 'wiki'], argValue })
  assert.deepEqual(calls, ['/api/v1/render/docs/search?q=canvas+guide&tag=wiki', '/api/v1/render/docs/search?tag=wiki'])
})

test('docs rollback posts an encoded revision rollback route', async () => {
  let request
  const client = { post: async (path, body) => { request = { path, body }; return { ok: true } } }
  await runDocsCommand({ client, sub: 'rollback', args: ['site one', 'blog/post', 'doc/2', 'v 4'] })
  assert.deepEqual(request, { path: '/api/v1/cms/site%20one/blog%2Fpost/doc%2F2/revisions/v%204/rollback', body: {} })
})
