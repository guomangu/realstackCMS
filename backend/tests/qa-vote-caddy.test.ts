import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { serve } from '@hono/node-server'
import test from 'node:test'
import { createQaVoteFixture } from './helpers/qa-vote-fixture.js'

const enabled = process.env.P67_RUN_CADDY === '1'
const safeEnv = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: process.env.HOME ?? '/home/gamo', XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR ?? '' }
const run = (args: string[]) => spawnSync('podman', args, { encoding: 'utf8', timeout: 5000, env: safeEnv })
const freePort = () => new Promise<number>((resolve, reject) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close((e) => e ? reject(e) : resolve(p)) }); s.on('error', reject) })

test('Caddy reverse_proxy normalizes spoofed XFF before duplicate vote checks', { skip: !enabled && 'P67_RUN_CADDY=1 required for the local Caddy sidecar' }, async () => {
  const fixture = await createQaVoteFixture()
  let apiServer: ReturnType<typeof serve> | undefined
  const apiPort = await new Promise<number>((resolve, reject) => {
    apiServer = serve({ fetch: fixture.app.fetch, hostname: '127.0.0.1', port: 0 }, (info) => resolve(info.port))
    apiServer.on('error', reject)
  })
  const name = `p67-vote-caddy-${process.pid}-${randomUUID().slice(0, 8)}`
  const config = fileURLToPath(new URL('./fixtures/p67/Caddyfile', import.meta.url))
  let containerStarted = false
  try {
    const edgePort = await freePort()
    const start = run(['run', '--detach', '--rm', '--pull=never', '--network', 'host', '--name', name, '-e', `P67_EDGE_PORT=${edgePort}`, '-e', `P67_API_PORT=${apiPort}`, '-v', `${config}:/etc/caddy/Caddyfile:ro,z`, 'docker.io/library/caddy:2-alpine', 'caddy', 'run', '--config', '/etc/caddy/Caddyfile', '--adapter', 'caddyfile'])
    assert.equal(start.status, 0, `Caddy sidecar failed to start: ${start.stderr}`)
    containerStarted = true
    const base = `http://127.0.0.1:${edgePort}`
    for (let i = 0; i < 40; i++) { try { if (await (await fetch(`${base}/_p67/health`)).text() === 'ok') break } catch {} await new Promise((r) => setTimeout(r, 100)) }
    assert.equal(await (await fetch(`${base}/_p67/health`)).text(), 'ok')
    const vote = async (xff: string) => fetch(`${base}${fixture.votePath}`, { method: 'POST', headers: { 'x-forwarded-for': xff } })
    const first = await vote('198.51.100.10'), second = await vote('203.0.113.20')
    assert.equal(first.status, 200); assert.equal(second.status, 409)
    assert.equal((await second.json() as { error: { code: string } }).error.code, 'DUPLICATE_VOTE')
    assert.equal(fixture.forwarded.length, 2); assert.equal(fixture.forwarded[0], fixture.forwarded[1])
    assert.ok(!fixture.forwarded[0]?.includes('198.51.100.10')); assert.ok(!fixture.forwarded[1]?.includes('203.0.113.20'))
    assert.equal(fixture.store.votes.size, 1); assert.equal(fixture.answer.votesCount, 1)
  } finally {
    if (containerStarted) { const cleaned = run(['rm', '-f', name]); assert.equal(cleaned.status, 0, cleaned.stderr) }
    apiServer?.close()
  }
})
