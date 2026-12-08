import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

function setup() {
  const calls: unknown[] = [], site = { id: 'site-a', slug: 'alpha' }
  const docs = { update: async (id: string, value: unknown) => { calls.push([id, value]); return { id, ...value as object } } }
  const media = { id: 'm1', siteId: 'site-a', storageKey: 'old', mimeType: 'image/png' }
  const dam = new Proxy({ list: async (sid: string) => ({ items: sid === media.siteId ? [media] : [] }), patch: async (sid: string, id: string, patch: unknown) => sid === media.siteId && id === media.id ? Object.assign(media, patch) : null }, { get: (target, key) => Reflect.get(target, key) ?? (async () => ({ ...media, storageKey: 'new' })) })
  const storage = new Proxy({ get: async () => Buffer.from('old'), put: async () => undefined, delete: async () => undefined }, { get: (target, key) => Reflect.get(target, key) ?? (async () => undefined) })
  const app = createApp({ authorizer: { authorize: async () => ({}) } as any, documents: { sites: { findBySlug: async () => site }, service: { documents: () => docs } } as any,
    mediaDam: { sites: { findBySlug: async () => site }, media: {} as any, dam: dam as any, storage: storage as any } })
  app.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? 500))
  return { app, calls }
}
const json = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

test('Craft inline patch and reorder update documents', async () => {
  const { app, calls } = setup()
  const patch = await app.request('/api/v1/cms/alpha/article/documents/a/inline', { ...json({ data: { title: 'Updated' } }), method: 'PATCH' })
  assert.equal(patch.status, 200)
  const reorder = await app.request('/api/v1/cms/alpha/article/reorder', json({ ids: ['a', 'b'] }))
  assert.equal(reorder.status, 200)
  assert.equal(calls.length, 3)
})

test('media edit metadata and replacement are site scoped', async () => {
  const { app } = setup()
  const edit = await app.request('/api/v1/cms/alpha/media/m1/edit-meta', json({ altText: 'New alt' }))
  assert.equal(edit.status, 200)
  const cross = await app.request('/api/v1/cms/alpha/media/foreign/edit-meta', json({ altText: 'nope' }))
  assert.equal(cross.status, 404)
  const form = new FormData(); form.append('file', new File([new Uint8Array([1, 2])], 'replacement.png', { type: 'image/png' }))
  const replaced = await app.request('/api/v1/cms/alpha/media/m1/replace', { method: 'PUT', body: form })
  assert.equal(replaced.status, 200)
  const crossReplace = await app.request('/api/v1/cms/alpha/media/foreign/replace', { method: 'PUT', body: form })
  assert.equal(crossReplace.status, 404)
})
