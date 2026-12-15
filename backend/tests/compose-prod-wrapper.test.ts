import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const settings = {
  POSTGRES_USER: 'cms', POSTGRES_PASSWORD: 'v9Q2kM7xP4dH8rT3nL5cB1sY6wF0zA9', POSTGRES_DB: 'cms',
  CMS_ADMIN_HOST: 'admin.acme.io', AUTH_SECRET: 'r8K3mV7qN2zT5bF9xP4hD6cL1wY0sG8a',
  CMS_PROD_DATA_DIR: '/srv/realstackcms-p70-qa',
  EMAIL_WEBHOOK_SECRET: 'm7Q3vP9xB2kL8cN5hR1dF6wY4sT0zG9a',
  CORS_ORIGINS: 'https://admin.acme.io', ACME_EMAIL: 'ops@acme.io', EMAIL_PROVIDER: 'webhook',
  EMAIL_FROM: 'noreply@acme.io', EMAIL_WEBHOOK_URL: 'https://hooks.acme.io/inbound',
}
type Settings = Record<string, string>
function run(action: string, changes: Settings = {}, extra = '', selectedEngine?: string) {
  const dir = mkdtempSync(join(root, 'backend/tests/.p70-wrapper-'))
  try {
    const log = join(dir, 'calls.json'), envFile = join(dir, 'settings.env')
    const engine = `#!${process.execPath}\nimport {writeFileSync} from 'node:fs'; writeFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(2)))\n`
      + `process.stdout.write(JSON.stringify([{Service:'backend',State:'running',Command:${JSON.stringify(settings.AUTH_SECRET)}}]))\n`
      + `process.stderr.write(${JSON.stringify(settings.POSTGRES_PASSWORD)})\n`
    for (const name of ['podman', 'docker']) writeFileSync(join(dir, name), engine, { mode: 0o755 })
    writeFileSync(envFile, Object.entries({ ...settings, ...changes }).map(([key, value]) => `${key}=${value}`).join('\n') + extra)
    const options = selectedEngine ? ['--engine', selectedEngine] : []
    const result = spawnSync(process.execPath, [join(root, 'scripts/compose-prod.mjs'), '--env-file', envFile, ...options, action], {
      cwd: root, env: { PATH: dir }, encoding: 'utf8', timeout: 30_000,
    })
    assert.ok(!result.error, `${action} wrapper failed to complete (${result.error?.code ?? 'unknown error'})`)
    const output = `${result.stdout}${result.stderr}`
    for (const secret of [settings.POSTGRES_PASSWORD, settings.AUTH_SECRET, settings.EMAIL_WEBHOOK_SECRET]) {
      assert.equal(output.includes(secret), false, 'wrapper output does not disclose secrets')
    }
    return { status: result.status, args: existsSync(log) ? JSON.parse(readFileSync(log, 'utf8')) as string[] : null }
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

test('production wrapper calls only the fake engine with explicit Compose files', () => {
  for (const [action, expected] of [['up', ['up', '-d', '--build']], ['build', ['build']], ['down', ['down']], ['ps', ['ps', '--format', 'json']]] as const) {
    const result = run(action)
    assert.equal(result.status, 0, `${action} succeeds with synthetic settings`)
    assert.ok(result.args, 'fake engine was called')
    const args = result.args
    assert.equal(args[args.indexOf('--env-file') + 1], '/dev/null', 'implicit env files are disabled')
    assert.ok(args[args.indexOf('-p') + 1] === 'realstackcms-prod', 'production has a dedicated project name')
    const files = args.flatMap((arg, i) => arg === '-f' ? [basename(args[i + 1])] : [])
    assert.ok(files.join(',') === 'compose.yaml,compose.prod.yaml', 'both production Compose files are used')
    assert.ok(args.slice(-expected.length).join(',') === expected.join(','), 'expected Compose action is used')
    assert.ok(!args.some(arg => arg.includes(settings.AUTH_SECRET) || arg.includes(settings.POSTGRES_PASSWORD)), 'secrets are not command arguments')
  }
})

test('production wrapper rejects invalid settings before invoking the engine', () => {
  for (const [changes, extra] of [
    [{ CMS_ADMIN_HOST: 'localhost' }, ''], [{ CORS_ORIGINS: 'https://other.acme.io' }, ''],
    [{ CMS_PROD_DATA_DIR: 'relative/path' }, ''], [{ CMS_PROD_DATA_DIR: '' }, ''],
    [{ CMS_PROD_DATA_DIR: '/' }, ''], [{ CMS_PROD_DATA_DIR: '/srv/p70/../other' }, ''],
    [{ CMS_PROD_DATA_DIR: '/srv/p70:other' }, ''], [{ CMS_PROD_DATA_DIR: root }, ''],
    [{ CMS_PROD_DATA_DIR: dirname(root) }, ''],
    [{ CORS_ORIGINS: 'https://admin.acme.io/path' }, ''], [{ CORS_ORIGINS: 'https://user@admin.acme.io' }, ''],
    [{ CORS_ORIGINS: 'https://admin.acme.io/?x=1' }, ''], [{ CORS_ORIGINS: 'https://admin.acme.io/#x' }, ''],
    [{ CMS_INTERNAL_SECRET: 'synthetic-internal-value' }, ''], [{}, '\nUNKNOWN_SETTING=x'],
    [{}, '\nAUTH_SECRET=duplicate'], [{}, '\nS3_BUCKET=${POSTGRES_DB}'],
  ] as [Settings, string][]) {
    const result = run('up', changes, extra)
    assert.equal(result.status, 1, 'invalid configuration fails closed')
    assert.equal(result.args, null, 'no engine invocation for invalid configuration')
  }
})

test('production wrapper supports an explicitly selected engine and rejects unknown engines', () => {
  const docker = run('build', {}, '', 'docker'), unknown = run('build', {}, '', 'unknown')
  assert.equal(docker.status, 0, 'explicit docker selection succeeds with the fake engine')
  assert.ok(docker.args, 'fake engine was called')
  assert.equal(unknown.status, 2, 'unsupported engine is a usage error')
  assert.equal(unknown.args, null, 'unsupported engine is never invoked')
})

test('check validates locally without invoking any engine', () => {
  const valid = run('check'), invalid = run('check', { CMS_ADMIN_HOST: 'localhost' })
  assert.equal(valid.status, 0, 'valid configuration passes local check')
  assert.equal(invalid.status, 1, 'invalid configuration fails local check')
  assert.equal(valid.args, null, 'valid check does not invoke an engine')
  assert.equal(invalid.args, null, 'invalid check does not invoke an engine')
})

test('down and ps remain available when production settings are invalid', () => {
  for (const action of ['down', 'ps']) {
    const result = run(action, { CMS_PROD_DATA_DIR: '', AUTH_SECRET: 'short' })
    assert.equal(result.status, 0, `${action} does not require a valid production preflight`)
    assert.ok(result.args, `${action} invokes the fake engine`)
  }
})
