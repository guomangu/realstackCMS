import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AdapterError } from '../src/core/base-adapter.js'
import { requireOsmEndpoint } from '../src/config/openstreetmap.js'
import { openstreetmapAdapter } from '../src/adapters/openstreetmap.adapter.js'
import { parseOsmExternalId, parseOverpassElement } from '../src/adapters/openstreetmap.response.js'

describe('adaptateur OpenStreetMap', () => {
  it('valide les trois types d’identifiants et rejette les formes invalides', () => {
    assert.deepEqual(parseOsmExternalId('node/123'), { type: 'node', id: '123' })
    assert.deepEqual(parseOsmExternalId('way/456'), { type: 'way', id: '456' })
    assert.deepEqual(parseOsmExternalId('relation/789'), { type: 'relation', id: '789' })
    for (const id of ['', 'node/0', 'node/-1', 'node/1x', 'area/1', 'node/9007199254740992']) {
      assert.throws(() => parseOsmExternalId(id), (error) => error instanceof AdapterError && error.code === 'INVALID_EXTERNAL_ID')
    }
  })

  it('utilise lat/lon des nœuds et center des ways/relations, avec description', () => {
    const node = parseOverpassElement({ elements: [{ type: 'node', id: 1, lat: 48, lon: 2, tags: { name: ' Gare ', description: 'Entrée ' } }] }, parseOsmExternalId('node/1'))
    assert.deepEqual([node.title, node.latitude, node.longitude, node.description], ['Gare', 48, 2, 'Entrée'])
    for (const type of ['way', 'relation'] as const) {
      const item = parseOverpassElement({ elements: [{ type, id: 2, lat: 0, lon: 0, center: { lat: 49, lon: 3 }, tags: { name: type } }] }, { type, id: '2' })
      assert.deepEqual([item.latitude, item.longitude], [49, 3])
    }
  })

  it('rejette réponse, objet, nom et coordonnées manquants ou invalides', () => {
    const requested = parseOsmExternalId('node/1')
    for (const payload of [null, {}, { elements: [] }, { elements: [{ type: 'node', id: 1, tags: { name: 'X' } }] }, { elements: [{ type: 'node', id: 1, lat: 91, lon: 2, tags: { name: 'X' } }] }, { elements: [{ type: 'node', id: 1, lat: 1, lon: 2, tags: {} }] }]) {
      assert.throws(() => parseOverpassElement(payload, requested), (error) => error instanceof AdapterError)
    }
  })

  it('rejette un ID avant configuration ou accès réseau', async () => {
    const previous = process.env.HARVESTER_OSM_ENDPOINT
    delete process.env.HARVESTER_OSM_ENDPOINT
    try {
      await assert.rejects(openstreetmapAdapter.execute({ externalId: 'way/0' }), (error) => error instanceof AdapterError && error.code === 'INVALID_EXTERNAL_ID')
    } finally {
      if (previous !== undefined) process.env.HARVESTER_OSM_ENDPOINT = previous
    }
  })

  it('exige un endpoint configuré et limite sa forme à un interpréteur HTTP(S)', () => {
    const previous = process.env.HARVESTER_OSM_ENDPOINT
    try {
      delete process.env.HARVESTER_OSM_ENDPOINT
      assert.throws(() => requireOsmEndpoint(), (error) => error instanceof AdapterError && error.code === 'MISSING_CONFIG')
      for (const value of ['file:///api/interpreter', 'https://overpass.test/map', 'https://overpass.test/api/interpreter?data=x', 'https://user:pass@overpass.test/api/interpreter']) {
        process.env.HARVESTER_OSM_ENDPOINT = value
        assert.throws(() => requireOsmEndpoint(), (error) => error instanceof AdapterError && error.code === 'INVALID_CONFIG')
      }
      process.env.HARVESTER_OSM_ENDPOINT = 'http://127.0.0.1:1234/api/interpreter'
      assert.equal(requireOsmEndpoint().pathname, '/api/interpreter')
    } finally {
      if (previous === undefined) delete process.env.HARVESTER_OSM_ENDPOINT
      else process.env.HARVESTER_OSM_ENDPOINT = previous
    }
  })
})
