import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const require = createRequire(import.meta.url), yaml = require('js-yaml') as { load: (s: string) => unknown }
type Service = { ports?: Array<string | { host_ip?: string; published?: string; target?: number }>; environment?: Record<string, string> | string[]; build?: { target?: string; args?: Record<string, string> | string[] }; volumes?: Array<string | { source?: string; target?: string }>; command?: unknown; entrypoint?: unknown; image?: string }
type Volume = { name?: string; driver_opts?: { device?: string; o?: string; type?: string } }
const config = (files: string[], overrides: Record<string, string> = {}) => {
  const safeEnv = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: process.env.HOME ?? '/home/gamo', API_PORT: '32100', HARVESTER_PORT: '32101', REDIS_PORT: '32102', DB_PORT: '32103', CADDY_HTTP_PORT: '32104', CADDY_HTTPS_PORT: '32105', POSTGRES_USER: 'postgres', POSTGRES_PASSWORD: 'synthetic-db-password', POSTGRES_DB: 'qa_test', DATABASE_URL: 'postgres://qa:synthetic-db-password@database:5432/qa_test', REDIS_URL: 'redis://redis:6379', AUTH_SECRET: 'synthetic-auth-secret-0123456789-abcdefgh', CMS_ADMIN_HOST: 'cms.qa.test', API_BASE_URL: 'https://cms.qa.test', CORS_ORIGINS: 'https://cms.qa.test', EXPO_PUBLIC_API_URL: 'https://cms.qa.test', CMS_STORAGE_DRIVER: 'local', EMAIL_PROVIDER: 'webhook', EMAIL_WEBHOOK_URL: 'https://hooks.qa.test/email', EMAIL_FROM: 'noreply@qa.test', NODE_ENV: 'development', CMS_BOOTSTRAP_ADMIN_TOKEN: '', CMS_INTERNAL_SECRET: '', CMS_PUBLIC_CNAME_TARGET: '', CMS_MEDIA_DIR: '/tmp/p70-qa-media', ACME_EMAIL: 'qa@example.test', ...overrides }
  const args = ['--env-file', '/dev/null', ...files.flatMap((f) => ['-f', f]), 'config']
  const podman = spawnSync('podman-compose', ['--version'], { env: safeEnv, stdio: 'ignore', timeout: 5000 }).status === 0
  const command = podman ? ['podman-compose'] : ['docker', 'compose']
  const result = spawnSync(command[0], [...command.slice(1), ...args], { cwd: root, env: { ...safeEnv, CMS_PROD_DATA_DIR: '/srv/realstackcms-p70-qa', EMAIL_WEBHOOK_SECRET: 'm7Q3vP9xB2kL8cN5hR1dF6wY4sT0zG9a' }, encoding: 'utf8', timeout: 15000 })
  assert.equal(result.status, 0, 'sanitized compose config failed')
  return yaml.load(result.stdout) as { name?: string; services?: Record<string, Service>; volumes?: Record<string, Volume> }
}
const hostIps = (service?: Service) => (service?.ports ?? []).map((p) => typeof p === 'string' ? p.split(':')[0] : p.host_ip ?? '')
const envMap = (service?: Service) => {
  if (!Array.isArray(service?.environment)) return service?.environment ?? {}
  return Object.fromEntries(service.environment.map((item) => { const index = item.indexOf('='); return [item.slice(0, index < 0 ? item.length : index), index < 0 ? '' : item.slice(index + 1)] }))
}

test('effective dev data and API ports bind only to loopback', () => {
  const dev = config(['compose.yaml']), prod = config(['compose.yaml', 'compose.prod.yaml'])
  for (const model of [dev, prod]) {
    const bindings = hostIps(model.services?.backend)
    assert.ok(bindings.length > 0, 'backend API port binding is present')
    assert.ok(bindings.every((ip) => ip === '127.0.0.1'), `backend host binding must be loopback (got ${bindings.join(',')})`)
  }
  for (const service of ['database', 'redis']) {
    const bindings = hostIps(dev.services?.[service])
    assert.ok(bindings.length > 0, `${service} port binding is present in development`)
    assert.ok(bindings.every((ip) => ip === '127.0.0.1'), `${service} host binding is loopback in development`)
  }
})

test('effective production Compose keeps data services private and secrets backend-only', () => {
  const optional = { CMS_STORAGE_DRIVER: 's3', S3_ENDPOINT: 'https://storage.acme.io', S3_BUCKET: 'qa-bucket', S3_REGION: 'us-east-1', S3_ACCESS_KEY_ID: 'p70-s3-access-id', S3_SECRET_ACCESS_KEY: 'p70-s3-synthetic-secret', S3_FORCE_PATH_STYLE: 'true', OIDC_ISSUER: 'https://issuer.acme.io', OIDC_CLIENT_ID: 'p70-oidc-client-id', OIDC_CLIENT_SECRET: 'p70-oidc-synthetic-secret', OIDC_REDIRECT_URI: 'https://api.acme.io/auth/oidc/callback' }
  const prod = config(['compose.yaml', 'compose.prod.yaml'], { ...optional, NODE_ENV: 'production', CMS_ADMIN_HOST: 'admin.acme.io', API_BASE_URL: 'https://wrong.acme.io', EXPO_PUBLIC_API_URL: 'https://wrong.acme.io', CORS_ORIGINS: 'https://admin.acme.io', ACME_EMAIL: 'ops@acme.io', DATABASE_URL: 'postgres://ignored:synthetic@wrong.qa.example:9999/wrong' })
  const services = prod.services ?? {}, backend = envMap(services.backend)
  assert.equal(hostIps(services.database).length, 0, 'PostgreSQL has no host-published port in production')
  assert.equal(hostIps(services.redis).length, 0, 'Redis has no host-published port in production')
  assert.equal(backend.NODE_ENV, 'production', 'backend runs in production mode')
  for (const name of ['DATABASE_URL', 'REDIS_URL', 'AUTH_SECRET', 'API_BASE_URL', 'EXPO_PUBLIC_API_URL', 'CORS_ORIGINS', 'EMAIL_PROVIDER', 'EMAIL_WEBHOOK_URL', 'EMAIL_WEBHOOK_SECRET', 'EMAIL_FROM', 'ACME_EMAIL']) {
    assert.ok(typeof backend[name] === 'string' && backend[name].length > 0, `${name} is passed to the backend`)
  }
  assert.ok(backend.DATABASE_URL.includes('@database:5432/'), 'backend database URL targets the private Compose service')
  assert.ok(backend.REDIS_URL === 'redis://redis:6379', 'backend Redis URL targets the private Compose service')
  assert.ok(backend.API_BASE_URL.startsWith('https://') && backend.EXPO_PUBLIC_API_URL.startsWith('https://'), 'API URLs use HTTPS')
  assert.ok(backend.API_BASE_URL === 'https://admin.acme.io' && backend.EXPO_PUBLIC_API_URL === 'https://admin.acme.io', 'API URLs are derived from the admin host')
  assert.ok(backend.CORS_ORIGINS.startsWith('https://') && backend.EMAIL_WEBHOOK_URL.startsWith('https://'), 'CORS and mail webhook URLs use HTTPS')
  assert.ok(backend.EMAIL_PROVIDER === 'webhook', 'production email provider is the HTTPS webhook')
  for (const [name, value] of Object.entries(optional)) assert.ok(backend[name] === value, `${name} is passed through to the backend`)
  const database = envMap(services.database), caddy = envMap(services.caddy)
  for (const name of ['POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB']) assert.ok(Boolean(database[name]), `${name} is passed to PostgreSQL`)
  const backendDb = new URL(backend.DATABASE_URL)
  assert.ok(backendDb.hostname === 'database' && backendDb.port === '5432' && backendDb.pathname.slice(1) === database.POSTGRES_DB, 'production database URL is built from the PostgreSQL service tuple')
  assert.ok(decodeURIComponent(backendDb.username) === database.POSTGRES_USER && decodeURIComponent(backendDb.password) === database.POSTGRES_PASSWORD, 'production database URL uses the PostgreSQL service credentials')
  assert.ok(caddy.ACME_EMAIL === 'ops@acme.io', 'ACME contact is passed to Caddy')
  assert.ok(caddy.CMS_ADMIN_HOST === 'admin.acme.io', 'Caddy receives the admin host')
  const frontendArgs = envMap({ environment: services.frontend?.build?.args })
  assert.ok(frontendArgs.EXPO_PUBLIC_API_URL === 'https://admin.acme.io', 'public API URL is a frontend build argument')
  for (const name of ['backend', 'harvester']) {
    const service = services[name], volumes = (service?.volumes ?? []).map(volume => typeof volume === 'string' ? volume.split(':')[1] : volume.target)
    assert.ok(service?.build?.target === 'production', `${name} builds the production image target`)
    assert.ok(service?.command == null && service?.entrypoint == null, `${name} uses the image command`)
    assert.ok(volumes.length === 1 && volumes[0] === '/app/data/media', `${name} mounts only media`)
  }
  for (const [name, folder] of [['backend', 'media'], ['harvester', 'media'], ['database', 'postgres'], ['redis', 'redis']]) {
    const sources = (services[name]?.volumes ?? []).map(volume => typeof volume === 'string' ? volume.split(':')[0] : volume.source)
    const source = sources[0] ?? '', volume = prod.volumes?.[source] ?? Object.values(prod.volumes ?? {}).find(item => item.name === source)
    assert.ok(volume?.driver_opts?.device === `/srv/realstackcms-p70-qa/${folder}` && volume.driver_opts.o?.includes('bind'), `${name} uses the isolated production data directory`)
  }
  assert.ok(services.database?.image?.includes('realstackcms-prod/postgres-pgvector-postgis'), 'production database image is isolated from development')
  const frontendConfig = JSON.stringify(services.frontend ?? {})
  for (const name of ['DATABASE_URL', 'POSTGRES_PASSWORD', 'REDIS_URL', 'AUTH_SECRET', 'CMS_BOOTSTRAP_ADMIN_TOKEN', 'EMAIL_WEBHOOK_SECRET', 'OIDC_CLIENT_SECRET', 'S3_SECRET_ACCESS_KEY']) {
    assert.equal(frontendConfig.includes(name), false, `${name} is not passed to the frontend`)
  }
})
