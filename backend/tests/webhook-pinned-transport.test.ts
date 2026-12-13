import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { createPinnedRequestOptions, requestPinnedWebhook } from '../src/cms/webhooks/webhook-pinned-transport.js'
import type { ValidatedPublicHttpTarget } from '../src/cms/security/public-http-url.js'

const addresses = [{ address: '93.184.216.34', family: 4 as const }, { address: '2606:2800:220:1:248:1893:25c8:1946', family: 6 as const }]

test('pinned request options retain host/SNI and only return validated addresses', async () => {
  const target: ValidatedPublicHttpTarget = { url: new URL('https://hooks.example.test:8443/path'), addresses }
  const options = createPinnedRequestOptions(target, { method: 'POST', headers: {}, body: '{}', signal: new AbortController().signal })
  assert.equal(options.servername, 'hooks.example.test')
  assert.equal(options.headers?.host, target.url.host)
  assert.equal(options.agent, false)
  assert.equal(typeof options.lookup, 'function')
  const resolved = await new Promise<unknown>((resolve, reject) => (options.lookup as any)('hooks.example.test', { all: true }, (error: Error | null, values: unknown) => error ? reject(error) : resolve(values)))
  assert.deepEqual(resolved, addresses)
})

test('pinned transport reaches only its controlled local IP and refuses redirects', async () => {
  let count = 0, host = '', remote = ''
  const server = createServer((request, response) => {
    count++; host = String(request.headers.host); remote = request.socket.remoteAddress ?? ''
    response.writeHead(302, { location: 'http://127.0.0.1/next' }).end()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const port = (server.address() as { port: number }).port
    const target: ValidatedPublicHttpTarget = { url: new URL(`http://webhook.test:${port}/hook`), addresses: [{ address: '127.0.0.1', family: 4 }] }
    await assert.rejects(() => requestPinnedWebhook(target, { method: 'POST', headers: {}, body: '{}', signal: new AbortController().signal }), /redirects are not allowed/)
    assert.equal(count, 1); assert.equal(host, `webhook.test:${port}`); assert.match(remote, /127\.0\.0\.1/)
  } finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())) }
})
