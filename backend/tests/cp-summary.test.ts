import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { ApiError } from '../src/lib/errors.js'

const site = { id: 'site-1', slug: 'craft-site' }
const create = (authorize: (scope: string) => Promise<unknown>) => createApp({
  cms: { sites: { findBySlug: async () => site } } as any,
  craft: { getCpSummary: async (id: string) => ({ siteId: id, queue: { pending: 2 }, dashboard: { documents: 5 } }) },
  authorizer: { authorize: async (_context: unknown, scope: string) => authorize(scope) } as any,
})

const request = (app: ReturnType<typeof create>) => app.request('/api/v1/admin/sites/craft-site/cp-summary')

test('Craft CP summary requires authorization', async () => {
  const unauthenticated = await request(create(async () => { throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication required.') }))
  assert.equal(unauthenticated.status, 401)
  const forbidden = await request(create(async () => { throw new ApiError(403, 'FORBIDDEN', 'Forbidden.') }))
  assert.equal(forbidden.status, 403)
})

test('Craft CP summary returns site-scoped dashboard and queue payload', async () => {
  const response = await request(create(async (scope) => { assert.equal(scope, 'site:read'); return {} }))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { siteId: 'site-1', queue: { pending: 2 }, dashboard: { documents: 5 } })
})
