import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fetchJson, HttpError, parseRetryAfter } from '../src/core/http-client.js'

describe('http-client', () => {
  it('parses Retry-After seconds and HTTP dates safely', () => {
    assert.equal(parseRetryAfter('12'), 12_000)
    assert.equal(parseRetryAfter('invalid'), undefined)
    const future = new Date(Date.now() + 5_000).toUTCString()
    const parsed = parseRetryAfter(future)
    assert.ok(parsed !== undefined && parsed >= 3_000 && parsed <= 6_000)
  })

  it('retries 408/503 but fails fast on 404, 429, bad JSON, invalid protocol and caller abort', async () => {
    const originalFetch = globalThis.fetch
    try {
      let calls = 0
      globalThis.fetch = async () => {
        calls += 1
        if (calls < 3) return new Response('busy', { status: calls === 1 ? 408 : 503 })
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      const res = await fetchJson<{ ok: boolean }>('https://example.test/api', {
        attempts: 3,
        baseDelayMs: 1,
      })
      assert.deepEqual(res, { ok: true })
      assert.equal(calls, 3)

      let notFoundCalls = 0
      globalThis.fetch = async () => {
        notFoundCalls += 1
        return new Response('missing', { status: 404 })
      }
      await assert.rejects(
        () => fetchJson('https://example.test/missing', { attempts: 3, baseDelayMs: 1 }),
        (err: unknown) => err instanceof HttpError && err.status === 404 && !err.retryable
      )
      assert.equal(notFoundCalls, 1)

      globalThis.fetch = async () => new Response('too many', { status: 429, headers: { 'retry-after': '7' } })
      await assert.rejects(
        () => fetchJson('https://example.test/limit', { attempts: 3, baseDelayMs: 1 }),
        (err: unknown) => err instanceof HttpError && err.status === 429 && err.retryAfterMs === 7_000
      )

      globalThis.fetch = async () => new Response('<html>oops</html>', { status: 200 })
      await assert.rejects(
        () => fetchJson('https://example.test/html', { attempts: 3, baseDelayMs: 1 }),
        (err: unknown) => err instanceof HttpError && !err.retryable
      )

      const controller = new AbortController()
      controller.abort()
      await assert.rejects(() => fetchJson('https://example.test/abort', { signal: controller.signal }))

      globalThis.fetch = async (_input, init) => new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal
        if (signal) {
          const keepAlive = setTimeout(() => {}, 50)
          signal.addEventListener('abort', () => { clearTimeout(keepAlive); reject(signal.reason) }, { once: true })
        }
      })
      await assert.rejects(
        () => fetchJson('https://example.test/timeout', { attempts: 1, timeoutMs: 5 }),
        (err: unknown) => err instanceof DOMException && err.name === 'TimeoutError'
      )
      await assert.rejects(() => fetchJson('file:///etc/passwd'), HttpError)
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
