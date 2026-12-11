import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createApp } from '../../backend/src/app.js'
import { closeDb as closeApiDb } from '../../backend/src/db/client.js'
import { runMigrations } from '../../backend/src/db/migrate.js'
import { closeQueues as closeApiQueues, enqueueHarvestJob, getQueue as getApiQueue } from '../../backend/src/lib/queue.js'
import { legacyHarvesterPlugin } from '../../examples/locations-harvester/backend/src/plugins/legacy-harvester/index.js'
import { openstreetmapAdapter } from '../src/adapters/openstreetmap.adapter.js'
import { closeQueues, startWorker } from '../src/core/queue-manager.js'
import { closeDb, getSql } from '../src/db/client.js'

const hasServices = Boolean(process.env.DATABASE_URL && process.env.REDIS_URL)

test('API → Redis → worker OSM → fixture locale → PostGIS + cache', {
  skip: !hasServices && 'DATABASE_URL et REDIS_URL requis (compose.test.yaml / CI)',
}, async () => {
  const numericId = String(Date.now())
  const externalId = `way/${numericId}`
  const previousEndpoint = process.env.HARVESTER_OSM_ENDPOINT
  let userAgent = ''
  let query = ''
  const fixture = createServer((request, response) => {
    userAgent = String(request.headers['user-agent'] ?? '')
    query = new URL(request.url ?? '/', 'http://127.0.0.1').searchParams.get('data') ?? ''
    response.writeHead(200, { 'content-type': 'application/json', connection: 'close' })
    response.end(JSON.stringify({ elements: [{ type: 'way', id: Number(numericId), center: { lat: 48.8566, lon: 2.3522 }, tags: { name: 'OSM local fixture', description: 'fixture description' } }] }))
  })
  let worker: Awaited<ReturnType<typeof startWorker>> | undefined
  let queue: ReturnType<typeof getApiQueue> | undefined
  let jobId: string | undefined
  let migrated = false

  try {
    await runMigrations(); migrated = true
    await new Promise<void>((resolve, reject) => { fixture.once('error', reject); fixture.listen(0, '127.0.0.1', resolve) })
    const address = fixture.address()
    assert.ok(address && typeof address !== 'string')
    process.env.HARVESTER_OSM_ENDPOINT = `http://127.0.0.1:${address.port}/api/interpreter`
    queue = getApiQueue('openstreetmap')
    await (await queue.client).del(queue.keys.limiter)
    worker = startWorker(openstreetmapAdapter); await worker.waitUntilReady()

    const app = createApp({ plugins: [legacyHarvesterPlugin({}, { harvest: { enqueue: enqueueHarvestJob } })] })
    const response = await app.request('/api/harvest/openstreetmap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ externalId }) })
    assert.equal(response.status, 202)
    const accepted = await response.json() as { jobId: string; status: string }
    assert.equal(accepted.status, 'accepted'); jobId = accepted.jobId
    const job = await queue.getJob(jobId); assert.ok(job)
    const deadline = Date.now() + 15_000
    let state = await job.getState()
    while (state !== 'completed' && state !== 'failed' && Date.now() < deadline) { await new Promise((resolve) => setTimeout(resolve, 50)); state = await job.getState() }
    assert.equal(state, 'completed')
    assert.match(userAgent, /^RealStackCMS-Harvester\//)
    assert.match(query, new RegExp(`way\\(${numericId}\\);out center tags`))
    const rows = await getSql()`SELECT title, description, ST_SRID(geom) AS srid, ST_X(geom) AS x, ST_Y(geom) AS y FROM locations WHERE source = 'openstreetmap' AND external_id = ${externalId}`
    assert.equal(rows.length, 1)
    assert.deepEqual([rows[0].title, rows[0].description, Number(rows[0].srid), Number(rows[0].x), Number(rows[0].y)], ['OSM local fixture', 'fixture description', 4326, 2.3522, 48.8566])
    const cache = await getSql()`SELECT payload->'elements'->0->'tags'->>'name' AS name FROM external_api_cache WHERE cache_key = ${`openstreetmap:${externalId}`}`
    assert.equal(cache[0]?.name, 'OSM local fixture')
  } finally {
    await worker?.close(true)
    if (jobId) await (await queue?.getJob(jobId))?.remove()
    if (migrated) { await getSql()`DELETE FROM external_api_cache WHERE cache_key = ${`openstreetmap:${externalId}`}`; await getSql()`DELETE FROM locations WHERE source = 'openstreetmap' AND external_id = ${externalId}` }
    if (queue) await (await queue.client).del(queue.keys.limiter)
    await closeQueues(); await closeApiQueues(); await closeDb(); await closeApiDb()
    if (fixture.listening) { fixture.closeAllConnections(); await new Promise<void>((resolve) => fixture.close(() => resolve())) }
    if (previousEndpoint === undefined) delete process.env.HARVESTER_OSM_ENDPOINT
    else process.env.HARVESTER_OSM_ENDPOINT = previousEndpoint
  }
})
