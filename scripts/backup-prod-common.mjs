import { spawnSync } from 'node:child_process'
import { closeSync, lstatSync, openSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { engineEnvironment, productionEnvironment, readProductionFile } from './compose-prod-env.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))

export function options(argv, mode) {
  const allowed = new Set(['--env-file', '--engine', '--project', ...(mode === 'backup' ? ['--output', '--stop-writers'] : ['--backup', '--confirm-project'])])
  const result = { engine: 'podman', project: 'realstackcms-prod' }, seen = new Set()
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (!allowed.has(key) || seen.has(key)) throw new Error('Invalid or duplicate option')
    seen.add(key)
    if (key === '--stop-writers') { result.stopWriters = true; continue }
    const value = argv[++i]
    if (!value || value.startsWith('--')) throw new Error('Missing option value')
    result[key.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value
  }
  if (!result.envFile || !['podman', 'docker'].includes(result.engine) || !/^[a-z0-9][a-z0-9_-]*$/.test(result.project)) throw new Error('Invalid environment, engine or project')
  if (mode === 'backup' && (!result.output || !result.stopWriters)) throw new Error('Backup requires --output and --stop-writers')
  if (mode === 'restore' && (!result.backup || result.confirmProject !== result.project)) throw new Error('Restore requires --backup and matching --confirm-project')
  return result
}

export function context(opts) {
  const loaded = readProductionFile(opts.envFile)
  if (loaded.errors.length) throw new Error('Cannot read production environment')
  const prepared = productionEnvironment(loaded.values, true)
  if (prepared.errors.length) throw new Error('Invalid production environment')
  if ((prepared.app.CMS_STORAGE_DRIVER || 'local') !== 'local') throw new Error('S3 requires a coordinated provider backup')
  const data = prepared.app.CMS_PROD_DATA_DIR
  if (realpathSync(data) !== data) throw new Error('Data directory must be canonical')
  return { ...opts, app: prepared.app, data, env: engineEnvironment(prepared.app) }
}

export function engine(ctx, args, stdio = ['ignore', 'pipe', 'ignore']) {
  const result = spawnSync(ctx.engine, args, { cwd: root, env: ctx.env, stdio, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  if (result.status !== 0) throw new Error('Container engine command failed')
  return result.stdout ?? ''
}

export function compose(ctx, args, stdio) {
  return engine(ctx, ['compose', '--env-file', '/dev/null', '-p', ctx.project, '-f', 'compose.yaml', '-f', 'compose.prod.yaml', ...args], stdio)
}

export function verifyVolumes(ctx, { allowMissingMedia = false } = {}) {
  const names = allowMissingMedia ? new Set(engine(ctx, ['volume', 'ls', '--format', '{{.Name}}']).trim().split(/\s+/)) : null
  for (const [name, dir] of [['prod_postgres', 'postgres'], ['prod_media', 'media'], ['prod_redis', 'redis']]) {
    const path = ctx.data + '/' + dir, volumeName = ctx.project + '_' + name
    if (!lstatSync(path).isDirectory() || realpathSync(path) !== path) throw new Error('Production data directory must be canonical')
    if (name === 'prod_media' && names && !names.has(volumeName)) continue
    const [volume] = JSON.parse(engine(ctx, ['volume', 'inspect', volumeName]))
    if (volume?.Driver !== 'local' || volume.Options?.type !== 'none' || volume.Options?.o !== 'bind' ||
      !volume.Options?.device || realpathSync(volume.Options.device) !== path) throw new Error('Production volume source mismatch')
  }
}

export function verifyDump(ctx, path) {
  const fd = openSync(path, 'r')
  try { compose(ctx, ['exec', '-T', 'database', 'pg_restore', '--list'], [fd, 'ignore', 'ignore']) }
  finally { closeSync(fd) }
}

export function runningWriters(ctx) {
  const ids = compose(ctx, ['ps', '-q']).trim().split(/\s+/).filter(Boolean)
  if (!ids.length) return []
  if (ids.some((id) => !/^[a-f0-9]{12,64}$/.test(id))) throw new Error('Invalid container list')
  const containers = JSON.parse(engine(ctx, ['inspect', ...ids]))
  return containers.filter((c) => {
    const labels = c.Config?.Labels ?? {}, service = labels['com.docker.compose.service'] ?? labels['io.podman.compose.service']
    if (!service) throw new Error('Missing Compose service label')
    return ['backend', 'harvester'].includes(service) && c.State?.Running === true
  }).map((c) => c.Id)
}

export async function locked(ctx, action) {
  const path = ctx.data + '/.backup-restore.lock', fd = openSync(path, 'wx', 0o600)
  try { writeFileSync(fd, String(process.pid)); return await action() }
  finally { closeSync(fd); unlinkSync(path) }
}

export function report(error) { console.error(error instanceof Error ? error.message : 'Operation failed'); process.exitCode = 1 }
