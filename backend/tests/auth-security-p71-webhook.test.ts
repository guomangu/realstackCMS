import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { EventEmitter } from 'node:events'
import https from 'node:https'
import { syncBuiltinESMExports } from 'node:module'
import test, { mock } from 'node:test'
import { resolvePublicHttpTarget } from '../src/cms/security/public-http-url.js'
import { sendSignedEmailWebhook, signEmailWebhook } from '../src/cms/email/signed-webhook.js'
import { createEmailService } from '../src/cms/email/email-service.js'

const secret = 'm7Q3vP9xB2kL8cN5hR1dF6wY4sT0zG9a'

test('webhook signs the timestamp and exact body, and rejects private DNS answers', async () => {
  const body = '{"to":"qa@acme.io"}', timestamp = '1797280000'
  const expected = 'sha256=' + createHmac('sha256', secret).update(timestamp + '.' + body).digest('hex')
  assert.ok(signEmailWebhook(body, timestamp, secret) === expected, 'HMAC matches exact payload')
  assert.ok(signEmailWebhook(body + ' ', timestamp, secret) !== expected, 'body changes invalidate signature')
  const target = await resolvePublicHttpTarget('https://hooks.acme.io/inbound', {
    lookupImpl: async () => [{ address: '8.8.8.8', family: 4 }],
  })
  assert.equal(target.addresses[0].address, '8.8.8.8')
  await assert.rejects(resolvePublicHttpTarget('https://hooks.acme.io', {
    lookupImpl: async () => [{ address: '8.8.8.8', family: 4 }, { address: '127.0.0.1', family: 4 }],
  }), /private/)
})

test('webhook pins the validated address and refuses redirects and insecure targets', async () => {
  let calls = 0, status = 204, options: any, sent = ''
  const replacement = ((_: URL, opts: unknown, callback: (res: unknown) => void) => {
    calls++; options = opts
    const req = new EventEmitter() as EventEmitter & { end: (body: string) => void }
    req.end = body => {
      sent = body
      queueMicrotask(() => {
        const res = Object.assign(new EventEmitter(), { statusCode: status, headers: status === 302 ? { location: 'https://other.acme.io' } : {}, resume: () => {} })
        callback(res); queueMicrotask(() => res.emit('end'))
      })
    }
    return req
  }) as unknown as typeof https.request
  const mocked = mock.method(https, 'request', replacement); syncBuiltinESMExports()
  try {
    const body = '{"to":"qa@acme.io"}'
    await sendSignedEmailWebhook('https://8.8.8.8/inbound', body, secret, true)
    assert.equal(calls, 1); assert.ok(sent === body)
    assert.ok(options.headers['x-realstack-signature'] === signEmailWebhook(body, options.headers['x-realstack-timestamp'], secret))
    let pinned = ''; options.lookup('ignored.example', {}, (_err: unknown, address: string) => { pinned = address })
    assert.equal(pinned, '8.8.8.8')
    let all: unknown
    options.lookup('ignored.example', { all: true }, (error: unknown, addresses: unknown) => {
      assert.equal(error, null); all = addresses
    })
    assert.deepEqual(all, [{ address: '8.8.8.8', family: 4 }], 'Node lookup with all returns pinned addresses')
    status = 302
    await assert.rejects(sendSignedEmailWebhook('https://8.8.8.8/inbound', body, secret, true), /redirect|rejected/i)
    assert.equal(calls, 2, 'redirect is not followed')
    await assert.rejects(sendSignedEmailWebhook('http://8.8.8.8/inbound', body, secret, true), /HTTPS/)
    await assert.rejects(sendSignedEmailWebhook('https://127.0.0.1/inbound', body, secret, true), /Private/)
    await assert.rejects(sendSignedEmailWebhook('https://8.8.8.8/inbound', body, '', true), /signing/)
    assert.equal(calls, 2, 'invalid targets never open a connection')
  } finally { mocked.mock.restore(); syncBuiltinESMExports() }
})

test('production email refuses console and reused signing secrets', async () => {
  const consoleService = createEmailService({ NODE_ENV: 'production', EMAIL_PROVIDER: 'console' })
  await assert.rejects(consoleService.send('qa@acme.io', 'test', 'body'), /webhook/)
  const reused = createEmailService({ NODE_ENV: 'production', EMAIL_PROVIDER: 'webhook', EMAIL_WEBHOOK_URL: 'https://8.8.8.8',
    AUTH_SECRET: secret, EMAIL_WEBHOOK_SECRET: secret })
  await assert.rejects(reused.send('qa@acme.io', 'test', 'body'), /distinct/)
})
