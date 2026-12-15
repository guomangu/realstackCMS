import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const auth = 'r8K3mV7qN2zT5bF9xP4hD6cL1wY0sG8a', db = 'v9Q2kM7xP4dH8rT3nL5cB1sY6wF0zA9'
const base = {
  NODE_ENV: 'production', DATABASE_URL: `postgres://cms:${db}@database:5432/cms`, REDIS_URL: 'redis://redis:6379',
  CMS_PROD_DATA_DIR: '/srv/realstackcms-p70-qa',
  EMAIL_WEBHOOK_SECRET: 'm7Q3vP9xB2kL8cN5hR1dF6wY4sT0zG9a',
  AUTH_SECRET: auth, CMS_ADMIN_HOST: 'admin.acme.io', API_BASE_URL: 'https://admin.acme.io',
  EXPO_PUBLIC_API_URL: 'https://admin.acme.io', CORS_ORIGINS: 'https://admin.acme.io', ACME_EMAIL: 'ops@acme.io',
  EMAIL_PROVIDER: 'webhook', EMAIL_FROM: 'noreply@acme.io', EMAIL_WEBHOOK_URL: 'https://hooks.acme.io/inbound',
}
const cases: [string, Record<string, string>][] = [
  ['localhost host', { CMS_ADMIN_HOST: 'localhost' }], ['IP host', { CMS_ADMIN_HOST: '127.0.0.1' }],
  ['wildcard host', { CMS_ADMIN_HOST: '*.acme.io' }], ['development host', { CMS_ADMIN_HOST: 'admin.local' }],
  ['development TLD', { CMS_ADMIN_HOST: 'admin.dev' }], ['reserved host', { CMS_ADMIN_HOST: 'admin.example' }],
  ['noncanonical host', { CMS_ADMIN_HOST: 'admin.acme.io.' }],
  ['host with port', { CMS_ADMIN_HOST: 'admin.acme.io:443' }], ['host with scheme', { CMS_ADMIN_HOST: 'https://admin.acme.io' }],
  ['CORS missing admin', { CORS_ORIGINS: 'https://studio.acme.io' }],
  ['HTTP origin', { CORS_ORIGINS: 'http://admin.acme.io' }], ['local origin', { CORS_ORIGINS: 'https://localhost' }],
  ['origin credentials', { CORS_ORIGINS: 'https://user:p70-credential@admin.acme.io' }],
  ['origin path', { CORS_ORIGINS: 'https://admin.acme.io/path' }], ['origin query', { CORS_ORIGINS: 'https://admin.acme.io/?x=1' }],
  ['origin fragment', { CORS_ORIGINS: 'https://admin.acme.io/#x' }],
  ['origin trailing slash', { CORS_ORIGINS: 'https://admin.acme.io/' }],
  ['origin default port', { CORS_ORIGINS: 'https://admin.acme.io:443' }],
  ['API path', { API_BASE_URL: 'https://admin.acme.io/path' }], ['frontend API query', { EXPO_PUBLIC_API_URL: 'https://admin.acme.io/?x=1' }],
  ['internal secret', { CMS_INTERNAL_SECRET: 't8V4mQ2xR7cN9pK1dF5hY6bL3wZ0sG8' }],
  ['missing webhook secret', { EMAIL_WEBHOOK_SECRET: '' }], ['reused webhook secret', { EMAIL_WEBHOOK_SECRET: auth }],
]
for (const [label, overrides] of cases) test(`production preflight rejects ${label}`, () => {
  const result = spawnSync(process.execPath, [resolve(root, 'backend/scripts/prod-preflight.mjs')], {
    cwd: root, env: { ...base, ...overrides }, encoding: 'utf8', timeout: 5000,
  })
  const output = `${result.stdout}${result.stderr}`
  for (const secret of [auth, db, 'p70-credential', 't8V4mQ2xR7cN9pK1dF5hY6bL3wZ0sG8']) {
    assert.equal(output.includes(secret), false, 'diagnostics do not disclose secrets')
  }
  assert.equal(result.status, 1, `${label} fails closed`)
})
