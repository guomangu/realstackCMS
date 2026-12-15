import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const dir = mkdtempSync(join(tmpdir(), 'realstackcms-ci-'))
const file = join(dir, 'production.env')
const secret = () => randomBytes(32).toString('hex')
const values = {
  POSTGRES_USER: 'ci_user', POSTGRES_PASSWORD: secret(), POSTGRES_DB: 'ci_db',
  CMS_PROD_DATA_DIR: '/var/tmp/realstackcms-ci-data', CMS_ADMIN_HOST: 'cms.acme.org',
  AUTH_SECRET: secret(), CORS_ORIGINS: 'https://cms.acme.org', ACME_EMAIL: 'ops@acme.org',
  EMAIL_PROVIDER: 'webhook', EMAIL_FROM: 'cms@acme.org',
  EMAIL_WEBHOOK_URL: 'https://mailer.acme.org/delivery', EMAIL_WEBHOOK_SECRET: secret(),
}
function check(config) {
  writeFileSync(file, Object.entries(config).map(([key, value]) => `${key}=${value}`).join('\n'), { mode: 0o600 })
  const result = spawnSync(process.execPath, ['scripts/compose-prod.mjs', '--env-file', file, 'check'], { encoding: 'utf8' })
  const output = (result.stdout ?? '') + (result.stderr ?? '')
  if ([values.AUTH_SECRET, values.POSTGRES_PASSWORD, values.EMAIL_WEBHOOK_SECRET].some((value) => output.includes(value))) {
    throw new Error('Production check exposed a test secret')
  }
  return result.status
}
try {
  if (check(values) !== 0 || check({ ...values, EMAIL_WEBHOOK_SECRET: '' }) === 0 ||
      check({ ...values, CMS_ADMIN_HOST: 'localhost' }) === 0) throw new Error('Production check failed')
  console.log('Production preflight checks passed.')
} finally { rmSync(dir, { recursive: true, force: true }) }
