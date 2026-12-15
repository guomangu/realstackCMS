import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const script = resolve(root, 'backend/scripts/prod-preflight.mjs')
const marker = 'P70SyntheticAuthSecret0123456789abcdef'
const bootstrapMarker = 'replace-this-placeholder-token'
const databaseSecret = 'q8V4nZ2xM7cP9rT5kW1hY6dL3sB0fG'
const unsafeSecret = (encoded: string) => `N7xQ2${encoded}vL9mR4cT8pK6zD1hJ5bY3`
const databaseUrl = (password: string) => `postgres://cms:${password}@database:5432/cms`
const valid = {
  NODE_ENV: 'production', DATABASE_URL: databaseUrl(databaseSecret),
  EMAIL_WEBHOOK_SECRET: 'm7Q3vP9xB2kL8cN5hR1dF6wY4sT0zG9a',
  CMS_PROD_DATA_DIR: '/srv/realstackcms-p70-qa',
  REDIS_URL: 'redis://redis:6379', AUTH_SECRET: marker, CMS_ADMIN_HOST: 'admin.acme.io', API_BASE_URL: 'https://admin.acme.io',
  EXPO_PUBLIC_API_URL: 'https://admin.acme.io', CORS_ORIGINS: 'https://admin.acme.io',
  CMS_STORAGE_DRIVER: 'local', EMAIL_PROVIDER: 'webhook',
  EMAIL_WEBHOOK_URL: 'https://webhook.acme.io/inbound', EMAIL_FROM: 'noreply@acme.io', ACME_EMAIL: 'ops@acme.io',
}
const privateValues = [marker, bootstrapMarker, databaseSecret, valid.EMAIL_WEBHOOK_SECRET, 'p70-synthetic-email-secret', 'p70-invalid-db-secret',
  ...['%40', '%23', '%25', '%20', '%41'].flatMap(code => [unsafeSecret(code), unsafeSecret(decodeURIComponent(code))])]
function run(overrides: Record<string, string | null> = {}) {
  const env: Record<string, string> = { PATH: process.env.PATH ?? '/usr/bin:/bin', ...valid }
  for (const [name, value] of Object.entries(overrides)) value === null ? delete env[name] : env[name] = value
  const result = spawnSync(process.execPath, [script], { cwd: root, env, encoding: 'utf8', timeout: 5000 })
  const output = `${result.stdout}${result.stderr}`
  for (const value of privateValues) assert.equal(output.includes(value), false, 'preflight diagnostics redact configured secrets')
  return { ...result, output }
}

test('production preflight accepts synthetic valid config without contacting services', () => {
  const result = run()
  assert.equal(result.status, 0, 'valid synthetic production settings pass')
})

test('production preflight names missing required settings without echoing values', () => {
  const result = run({ DATABASE_URL: null, AUTH_SECRET: null, CMS_ADMIN_HOST: null, API_BASE_URL: null, EXPO_PUBLIC_API_URL: null, CORS_ORIGINS: null, EMAIL_WEBHOOK_URL: null, EMAIL_FROM: null, ACME_EMAIL: null })
  assert.equal(result.status, 1, 'missing production settings fail closed')
  for (const name of ['DATABASE_URL', 'AUTH_SECRET', 'CMS_ADMIN_HOST', 'API_BASE_URL', 'EXPO_PUBLIC_API_URL', 'CORS_ORIGINS', 'EMAIL_WEBHOOK_URL', 'EMAIL_FROM', 'ACME_EMAIL']) {
    assert.ok(result.output.includes(name), `diagnostic identifies ${name}`)
  }
})

for (const [label, overrides] of [
  ['non-production mode', { NODE_ENV: 'development' }],
  ['local database host', { DATABASE_URL: 'postgres://qa:p70-invalid-db-secret@localhost:5432/qa_test' }],
  ['database URL without credentials', { DATABASE_URL: 'postgres://database:5432/qa_test' }],
  ['URI-unsafe database username', { DATABASE_URL: `postgres://cms%40other:${databaseSecret}@database:5432/cms` }],
  ['URI-unsafe slash in database username', { DATABASE_URL: `postgres://cms%2Fother:${databaseSecret}@database:5432/cms` }],
  ['URI-unsafe hash in database username', { DATABASE_URL: `postgres://cms%23other:${databaseSecret}@database:5432/cms` }],
  ['URI-unsafe query in database username', { DATABASE_URL: `postgres://cms%3Fother:${databaseSecret}@database:5432/cms` }],
  ['URI-unsafe encoding in database username', { DATABASE_URL: `postgres://cm%41:${databaseSecret}@database:5432/cms` }],
  ['URI-unsafe database name', { DATABASE_URL: `postgres://cms:${databaseSecret}@database:5432/cms%2Fother` }],
  ['URI-unsafe hash in database name', { DATABASE_URL: `postgres://cms:${databaseSecret}@database:5432/cms%23other` }],
  ['URI-unsafe query in database name', { DATABASE_URL: `postgres://cms:${databaseSecret}@database:5432/cms%3Fother` }],
  ['URI-unsafe at sign in database name', { DATABASE_URL: `postgres://cms:${databaseSecret}@database:5432/cms%40other` }],
  ['URI-unsafe encoding in database name', { DATABASE_URL: `postgres://cms:${databaseSecret}@database:5432/cm%41` }],
  ['database name with extra path', { DATABASE_URL: `${databaseUrl(databaseSecret)}/other` }],
  ['database URL with query', { DATABASE_URL: `${databaseUrl(databaseSecret)}?sslmode=require` }],
  ['database URL with fragment', { DATABASE_URL: `${databaseUrl(databaseSecret)}#fragment` }],
  ['database URL with empty query', { DATABASE_URL: `${databaseUrl(databaseSecret)}?` }],
  ['database URL with empty fragment', { DATABASE_URL: `${databaseUrl(databaseSecret)}#` }],
  ['weak PostgreSQL password', { DATABASE_URL: 'postgres://cms:short@database:5432/cms' }],
  ['URI-unsafe at sign in PostgreSQL password', { DATABASE_URL: databaseUrl(unsafeSecret('%40')) }],
  ['URI-unsafe hash in PostgreSQL password', { DATABASE_URL: databaseUrl(unsafeSecret('%23')) }],
  ['URI-unsafe percent in PostgreSQL password', { DATABASE_URL: databaseUrl(unsafeSecret('%25')) }],
  ['URI-unsafe space in PostgreSQL password', { DATABASE_URL: databaseUrl(unsafeSecret('%20')) }],
  ['URI-unsafe encoding in PostgreSQL password', { DATABASE_URL: databaseUrl(unsafeSecret('%41')) }],
  ['invalid Redis scheme', { REDIS_URL: 'http://redis:6379' }],
  ['local Redis host', { REDIS_URL: 'redis://127.0.0.1:6379' }],
  ['short authentication secret', { AUTH_SECRET: 'short' }],
  ['placeholder bootstrap secret', { CMS_BOOTSTRAP_ADMIN_TOKEN: bootstrapMarker }],
  ['local or insecure API base', { API_BASE_URL: 'http://localhost:3000' }],
  ['local frontend API URL', { EXPO_PUBLIC_API_URL: 'http://127.0.0.1:3000' }],
  ['placeholder ACME email', { ACME_EMAIL: 'admin@example.com' }],
  ['insecure or local CORS origins', { CORS_ORIGINS: 'http://localhost:8081' }],
  ['unsupported email provider', { EMAIL_PROVIDER: 'console' }],
  ['unimplemented SMTP provider', { EMAIL_PROVIDER: 'smtp' }],
  ['insecure email webhook', { EMAIL_WEBHOOK_URL: 'http://localhost/hook' }],
  ['invalid sender address', { EMAIL_FROM: 'not-an-email' }],
  ['incomplete S3 configuration', { CMS_STORAGE_DRIVER: 's3' }],
  ['incomplete OIDC configuration', { OIDC_ISSUER: 'https://issuer.qa.example' }],
] as const) {
  test(`production preflight rejects ${label}`, () => {
    const result = run(overrides)
    assert.equal(result.status, 1, `${label} must fail closed`)
    if (label.includes('PostgreSQL password')) {
      assert.ok(result.output.includes('DATABASE_URL'), 'database password errors identify only the URL setting')
      assert.equal(result.output.includes('POSTGRES_PASSWORD'), false, 'no second password setting is named')
    }
    if (label.startsWith('URI-unsafe') && label.includes('PostgreSQL password')) {
      assert.ok(result.output.includes('DATABASE_URL') && result.output.includes('URL-safe'), 'URL-safe rule is the reason for rejection')
    }
    if (label.includes('database username') || label.includes('database name') || label.includes('database URL with')) {
      assert.ok(result.output.includes('DATABASE_URL'), 'database identity errors identify the URL setting')
    }
  })
}
