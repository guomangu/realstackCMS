import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { runScheduledPublish, type ScheduledPublishDeps } from '../src/workers/scheduled-publish.worker.js'

describe('scheduled-publish worker (logique pure)', () => {
  it('publie uniquement si toujours scheduled et non supprim\u00e9, avec r\u00e9vision system', async () => {
    const events: string[] = []
    const makeDeps = (status: string, deleted = false): ScheduledPublishDeps => ({
      findDoc: async () => ({ id: 'd1', status, deletedAt: deleted ? new Date() : null, version: 2, data: { titre: 'X' } }),
      publish: async () => events.push('publish'),
      addRevision: async (rev) => events.push(`rev:${rev.version}:${rev.status}`),
      onPublished: async () => events.push('invalidate'),
    })
    await runScheduledPublish(makeDeps('scheduled'), { docId: 'd1', siteId: 's1' })
    assert.deepEqual(events, ['publish', 'rev:3:published', 'invalidate'])
    events.length = 0
    await runScheduledPublish(makeDeps('published'), { docId: 'd1', siteId: 's1' })
    await runScheduledPublish(makeDeps('scheduled', true), { docId: 'd1', siteId: 's1' })
    assert.deepEqual(events, [], 'aucun effet si d\u00e9j\u00e0 publi\u00e9 ou supprim\u00e9')
  })

  it('unpublish programm\u00e9 repasse en draft avec r\u00e9vision, et ne touche pas un brouillon', async () => {
    const events: string[] = []
    const makeDeps = (status: string): ScheduledPublishDeps => ({
      findDoc: async () => ({ id: 'd1', status, deletedAt: null, version: 4, data: {} }),
      publish: async () => events.push('publish'),
      unpublish: async () => events.push('unpublish'),
      addRevision: async (rev) => events.push(`rev:${rev.status}`),
    })
    await runScheduledPublish(makeDeps('published'), { docId: 'd1', siteId: 's1', action: 'unpublish' })
    assert.deepEqual(events, ['unpublish', 'rev:draft'])
    events.length = 0
    await runScheduledPublish(makeDeps('draft'), { docId: 'd1', siteId: 's1', action: 'unpublish' })
    assert.deepEqual(events, [])
  })
})
