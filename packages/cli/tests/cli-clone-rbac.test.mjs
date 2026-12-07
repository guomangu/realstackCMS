import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createApiClient } from '../src/http.mjs'
import { runSitesUsersCommand } from '../src/index.mjs'

test('site clone and user role commands call local HTTP endpoints', async () => {
  const calls = []
  const server = createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    calls.push({ method: req.method, url: req.url, body: JSON.parse(body || '{}') })
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true }))
  })
  let listening = true
  try { await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject)) }
  catch (error) { if (error.code !== 'EPERM') throw error; listening = false }
  try {
    const fetchImpl = async (url, init) => {
      calls.push({ method: init.method, url: new URL(url).pathname, body: JSON.parse(init.body || '{}') })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }
    const client = listening ? createApiClient({ baseUrl: `http://127.0.0.1:${server.address().port}` }) : createApiClient({ baseUrl: 'http://local.stub', fetchImpl })
    await runSitesUsersCommand({ client, command: 'sites', args: ['clone', 'source', 'target', '--name', 'Target', '--no-content'] })
    await runSitesUsersCommand({ client, command: 'users', args: ['role', 'target', 'user/1', 'editor'] })
    assert.deepEqual(calls, [
      { method: 'POST', url: '/api/v1/admin/sites/source/clone', body: { slug: 'target', name: 'Target', includeContent: false } },
      { method: 'PATCH', url: '/api/v1/admin/sites/target/end-users/user%2F1/role', body: { roleSlug: 'editor' } },
    ])
  } finally { if (listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())) }
})
