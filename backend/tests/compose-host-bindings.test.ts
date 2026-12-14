import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const require = createRequire(import.meta.url), yaml = require('js-yaml') as { load: (s: string) => unknown }
type Service = { ports?: Array<string | { host_ip?: string; published?: string; target?: number }> }
const config = (...files: string[]) => {
  const safeEnv = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: process.env.HOME ?? '/home/gamo', API_PORT: '32100', HARVESTER_PORT: '32101', REDIS_PORT: '32102', DB_PORT: '32103', CADDY_HTTP_PORT: '32104', CADDY_HTTPS_PORT: '32105', POSTGRES_USER: 'postgres', POSTGRES_PASSWORD: 'postgres_password', POSTGRES_DB: 'qa_test', AUTH_SECRET: 'qa-only', CMS_BOOTSTRAP_ADMIN_TOKEN: '', CMS_INTERNAL_SECRET: '', CMS_PUBLIC_CNAME_TARGET: '', CMS_MEDIA_DIR: '/tmp/p67-qa-media', CORS_ORIGINS: 'http://localhost:8081', ACME_EMAIL: 'qa@example.test' }
  const args = ['compose', '--env-file', '/dev/null', ...files.flatMap((f) => ['-f', f]), 'config']
  const result = spawnSync('podman', args, { cwd: root, env: safeEnv, encoding: 'utf8' })
  assert.equal(result.status, 0, `sanitized compose config failed: ${result.stderr}`)
  return yaml.load(result.stdout) as { services?: Record<string, Service> }
}
const hostIps = (service?: Service) => (service?.ports ?? []).map((p) => typeof p === 'string' ? p.split(':')[0] : p.host_ip ?? '')

test('effective dev and prod Compose bind backend API only to loopback', () => {
  const dev = config('compose.yaml'), prod = config('compose.yaml', 'compose.prod.yaml')
  for (const model of [dev, prod]) {
    const bindings = hostIps(model.services?.backend)
    assert.ok(bindings.length > 0, 'backend API port binding is present')
    assert.ok(bindings.every((ip) => ip === '127.0.0.1'), `backend host binding must be loopback (got ${bindings.join(',')})`)
  }
})
