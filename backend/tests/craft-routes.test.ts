import test from 'node:test'
import assert from 'node:assert/strict'
import { InMemoryCraftStore } from '../src/cms/admin/craft-stores.js'
import { createApp } from '../src/app.js'

test('Craft routes persist tenant scoped drafts and saved index views', async () => {
  const craft = new InMemoryCraftStore()
  const sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) } as any
  const app = createApp({ craft, cms: { sites } as any })
  const send = (path: string, method: string, body?: unknown) => app.request(path, {
    method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
  })
  const view = await send('/api/v1/admin/sites/alpha/craft/views', 'POST', {
    entityUid: 'article', name: 'Editorial', config: { columns: ['title'] },
  })
  assert.equal(view.status, 201)
  assert.equal((await (await send('/api/v1/admin/sites/alpha/craft/views', 'GET')).json() as any).items.length, 1)
  const draft = await send('/api/v1/admin/sites/alpha/craft/documents/doc-1/draft', 'PUT', {
    content: { title: 'Draft title' },
  })
  assert.equal(draft.status, 201)
  assert.equal((await (await send('/api/v1/admin/sites/alpha/craft/documents/doc-1/draft', 'GET')).json() as any).items.length, 1)
  assert.equal((await send('/api/v1/admin/sites/beta/craft/views?entityUid=article', 'GET')).status, 200)
  assert.equal((await (await send('/api/v1/admin/sites/beta/craft/views?entityUid=article', 'GET')).json() as any).items.length, 0)
  assert.equal((await send('/api/v1/admin/sites/alpha/craft/documents/doc-1/presence', 'POST', {})).status, 200)
})
