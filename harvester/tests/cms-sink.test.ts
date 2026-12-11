import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { linkChildren, upsertDocument, type CmsSinkStore } from '../src/core/cms-sink.js'

describe('cms-sink', () => {
  it('upsert idempotent par (site, entity, source, externalId) + linkChildren', async () => {
    const docs = new Map<string, { id: string; data: unknown }>()
    const links: { sourceDocId: string; fieldName: string; targetDocId: string }[] = []
    let seq = 0
    const store: CmsSinkStore = {
      findByExternal: async (input) => [...docs.values()].find((d) => d.id === `${input.externalSource}:${input.externalId}`) ?? null,
      insertDoc: async (input) => {
        seq += 1
        const id = `${input.externalSource}:${input.externalId}`
        docs.set(id, { id, data: input.data })
        return { id }
      },
      updateDoc: async (id, patch) => {
        docs.set(id, { id, data: patch.data })
      },
      link: async (entry) => {
        links.push(entry)
      },
    }
    const input = { siteId: 's1', entityUid: 'place', externalSource: 'osm', externalId: '42', data: { nom: 'A' } }
    const first = await upsertDocument(store, input)
    const second = await upsertDocument(store, { ...input, data: { nom: 'B' } })
    assert.equal(first.created, true)
    assert.equal(second.created, false)
    assert.equal(second.id, first.id)
    assert.equal(docs.size, 1, 'pas de doublon')
    await linkChildren(store, { siteId: 's1', sourceDocId: first.id, sourceEntityUid: 'place' }, 'photos', [
      { targetDocId: 'p1', targetEntityUid: 'photo' },
      { targetDocId: 'p2', targetEntityUid: 'photo' },
    ])
    assert.equal(links.length, 2)
    assert.equal(links[1].position ?? 1, 1)
  })
})
