import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { createApp } from '../../backend/src/app.js'
import { closeDb as closeApiDb } from '../../backend/src/db/client.js'
import { runMigrations } from '../../backend/src/db/migrate.js'
import { closeQueues as closeApiQueues, enqueueHarvestJob, getQueue as getApiQueue } from '../../backend/src/lib/queue.js'
import { legacyHarvesterPlugin } from '../../examples/locations-harvester/backend/src/plugins/legacy-harvester/index.js'
import { exampleAdapter, SOURCE } from '../src/adapters/example.adapter.js'
import { closeQueues, queueName, startWorker } from '../src/core/queue-manager.js'
import { closeDb, getSql } from '../src/db/client.js'

const hasServices = Boolean(process.env.DATABASE_URL && process.env.REDIS_URL)

test('API harvest route → Redis → Harvester → PostGIS', {
  skip: !hasServices && 'DATABASE_URL et REDIS_URL requis (compose.test.yaml / CI)',
}, async () => {
  const externalId = `p6-${randomUUID()}`
  const previousUrl = process.env.HARVESTER_EXAMPLE_URL
  const fixture = createServer((request, response) => {
    response.writeHead(request.url === `/items/${externalId}` ? 200 : 404, { 'content-type': 'application/json', connection: 'close' })
    response.end(JSON.stringify({ id: externalId, label: 'P6 fixture', latitude: 48.8566, longitude: 2.3522 }))
  })
  let worker: Awaited<ReturnType<typeof startWorker>> | undefined
  let apiQueue: ReturnType<typeof getApiQueue> | undefined
  let jobId: string | undefined
  let migrated = false

  try {
    await runMigrations()
    migrated = true
    await new Promise<void>((resolve, reject) => {
      fixture.once('error', reject)
      fixture.listen(0, '127.0.0.1', resolve)
    })
    const address = fixture.address()
    assert.ok(address && typeof address !== 'string')
    process.env.HARVESTER_EXAMPLE_URL = `http://127.0.0.1:${address.port}`
    worker = startWorker(exampleAdapter)
    await worker.waitUntilReady()
    apiQueue = getApiQueue(SOURCE)

    const app = createApp({ plugins: [legacyHarvesterPlugin({}, { harvest: { enqueue: enqueueHarvestJob } })] })
    const response = await app.request('/api/harvest/example', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ externalId }),
    })
    assert.equal(response.status, 202)
    const accepted = await response.json() as { queue: string; jobId: string; status: string }
    assert.equal(accepted.status, 'accepted')
    assert.equal(accepted.queue, queueName(SOURCE))
    jobId = accepted.jobId
    const job = await apiQueue.getJob(jobId)
    assert.ok(job, 'API doit déposer un job dans Redis')
    assert.deepEqual(job.data, { externalId })
    const deadline = Date.now() + 15_000
    let state = await job.getState()
    while (state !== 'completed' && state !== 'failed' && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      state = await job.getState()
    }
    assert.equal(state, 'completed', 'Harvester doit traiter le job Redis jusqu’au bout')

    const rows = await getSql()`SELECT title, latitude, longitude, ST_SRID(geom) AS srid, ST_X(geom) AS x, ST_Y(geom) AS y FROM locations WHERE source = ${SOURCE} AND external_id = ${externalId}`
    assert.equal(rows.length, 1)
    assert.equal(rows[0].title, 'P6 fixture')
    assert.equal(Number(rows[0].srid), 4326)
    assert.equal(Number(rows[0].x), 2.3522)
    assert.equal(Number(rows[0].y), 48.8566)
    const cache = await getSql()`SELECT payload->>'label' AS label FROM external_api_cache WHERE cache_key = ${`${SOURCE}:${externalId}`}`
    assert.equal(cache[0]?.label, 'P6 fixture')
  } finally {
    await worker?.close(true)
    if (jobId) {
      const job = await apiQueue?.getJob(jobId)
      await job?.remove()
    }
    if (migrated) {
      await getSql()`DELETE FROM external_api_cache WHERE cache_key = ${`${SOURCE}:${externalId}`}`
      await getSql()`DELETE FROM locations WHERE source = ${SOURCE} AND external_id = ${externalId}`
    }
    await closeQueues()
    await closeApiQueues()
    await closeDb()
    await closeApiDb()
    if (fixture.listening) {
      fixture.closeAllConnections()
      await new Promise<void>((resolve) => fixture.close(() => resolve()))
    }
    if (previousUrl === undefined) delete process.env.HARVESTER_EXAMPLE_URL
    else process.env.HARVESTER_EXAMPLE_URL = previousUrl
  }
})
