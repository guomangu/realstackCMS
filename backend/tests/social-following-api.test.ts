import assert from 'node:assert/strict'
import test from 'node:test'
import { setup } from './helpers/social-interactions-api.js'
import { generateOpenApi } from '../src/cms/ai/openapi-generator.js'
import { generateLlmsDoc } from '../src/cms/ai/ai-llms-doc.js'

test('following feed requires a same-site visitor and returns only followed published authors newest-first', async () => {
  const ctx = await setup(), path = '/api/v1/public/demo/social/following/post'
  assert.equal((await ctx.app.request(path)).status, 401)
  assert.equal((await ctx.app.request(path, { headers: ctx.headers(ctx.expiredToken(ctx.alice.id)) })).status, 401)
  assert.equal((await ctx.app.request(path, { headers: ctx.headers(ctx.token(ctx.alice.id, 'other-site')) })).status, 401)
  assert.equal((await ctx.app.request('/api/v1/public/foreign/social/following/post', { headers: ctx.headers(ctx.token(ctx.alice.id)) })).status, 401)
  const otherSite = await ctx.app.request('/api/v1/public/foreign/social/following/post', { headers: ctx.headers(ctx.token(ctx.foreign.id, 'site-other')) })
  assert.equal(otherSite.status, 200)
  assert.deepEqual((await otherSite.json() as { items: unknown[] }).items, [])
  const headers = ctx.headers(ctx.token(ctx.alice.id))
  assert.equal((await ctx.app.request(`${path.replace('/following/post', '/profiles/bob')}/follow`, { method: 'POST', headers })).status, 200)
  const response = await ctx.app.request(path, { headers })
  assert.equal(response.status, 200)
  const items = (await response.json() as { items: { id: string; createdAt: string; publishedAt: string | null; data: Record<string, unknown> }[] }).items
  assert.deepEqual(items.map((item) => item.id), ['bob-new', 'bob-legacy', 'bob-old'])
  assert.deepEqual(ctx.documentSort(), ['publishedAt:desc', 'createdAt:desc'])
  assert.equal(items[0]!.publishedAt, '2026-03-04T00:00:00.000Z')
  assert.equal(items[1]!.publishedAt, null)
  assert.ok(Date.parse(items[0]!.publishedAt ?? items[0]!.createdAt) > Date.parse(items[1]!.createdAt))
  assert.equal('secret' in items[0]!.data, false)
  assert.equal(items[0]!.data.author, 'bob')
  assert.equal(items[0]!.data.imageUrl, '/api/v1/media/photo')
  assert.equal((await ctx.app.request('/api/v1/public/missing/social/following/post', { headers })).status, 404)
  await ctx.app.request(`${path.replace('/following/post', '/profiles/bob')}/follow`, { method: 'DELETE', headers })
  assert.deepEqual((await (await ctx.app.request(path, { headers })).json() as { items: unknown[] }).items, [])
})

test('following feed route is advertised as visitor-authenticated OpenAPI', () => {
  const operation = (generateOpenApi(undefined).paths as Record<string, any>)['/api/v1/public/{siteSlug}/social/following/{entityUid}'].get
  assert.deepEqual(operation.security, [{ endUserBearer: [] }])
  assert.match(generateLlmsDoc(), /social\/following\/post/)
})

test('opt-in diagnostics report only the failing phase and SQLSTATE', async () => {
  const ctx = await setup({ followingSqlState: '22P02' }), path = '/api/v1/public/demo/social/following/post'
  const headers = ctx.headers(ctx.token(ctx.alice.id)), original = console.error, prior = process.env.P53_FOLLOWING_DIAGNOSTICS
  const output: unknown[][] = []
  await ctx.app.request('/api/v1/public/demo/social/profiles/bob/follow', { method: 'POST', headers })
  process.env.P53_FOLLOWING_DIAGNOSTICS = '1'
  console.error = (...args: unknown[]) => { output.push(args) }
  try { assert.equal((await ctx.app.request(path, { headers })).status, 400) }
  finally { console.error = original; if (prior === undefined) delete process.env.P53_FOLLOWING_DIAGNOSTICS; else process.env.P53_FOLLOWING_DIAGNOSTICS = prior }
  assert.deepEqual(output, [['P53_FOLLOWING_DIAGNOSTIC', 'documents', '22P02']])
})
