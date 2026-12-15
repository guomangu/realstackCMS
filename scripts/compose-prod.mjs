#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { engineEnvironment, productionEnvironment, readProductionFile } from './compose-prod-env.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const usage = () => { console.error('Usage : node scripts/compose-prod.mjs --env-file PATH [--engine podman|docker] check|up|build|down|ps'); process.exit(2) }
if (args[0] !== '--env-file' || !args[1]) usage()
const path = args[1]
let rest = args.slice(2), engine = 'podman'
if (rest[0] === '--engine') { engine = rest[1]; rest = rest.slice(2) }
const actions = { check: [], up: ['up', '-d', '--build'], build: ['build'], down: ['down'], ps: ['ps', '--format', 'json'] }
if (!['podman', 'docker'].includes(engine) || rest.length !== 1 || !Object.hasOwn(actions, rest[0])) usage()
const action = rest[0], validate = ['check', 'up', 'build'].includes(action)
const loaded = readProductionFile(path)
const prepared = loaded.errors.length ? loaded : productionEnvironment(loaded.values, validate)
if (prepared.errors.length) { for (const error of prepared.errors) console.error(error); process.exit(1) }
const app = prepared.app
if (validate) {
  const check = spawnSync(process.execPath, ['backend/scripts/prod-preflight.mjs'], { cwd: root, env: app, encoding: 'utf8', maxBuffer: 65536 })
  if (check.status !== 0) {
    console.error('Préflight production refusé.')
    for (const line of (check.stderr ?? '').split('\n')) if (/^- [A-Z][A-Z0-9_]*: /.test(line)) console.error(line)
    process.exit(1)
  }
}
if (action === 'check') { console.log('Préflight production réussi.'); process.exit(0) }
console.log('Exécution Compose de production en cours.')
const command = ['compose', '--env-file', '/dev/null', '-p', 'realstackcms-prod', '-f', 'compose.yaml', '-f', 'compose.prod.yaml', ...actions[action]]
const result = spawnSync(engine, command, { cwd: root, env: engineEnvironment(app), encoding: 'utf8', maxBuffer: 1048576,
  stdio: ['ignore', action === 'ps' ? 'pipe' : 'ignore', 'ignore'] })
if (result.status !== 0) { console.error('La commande Compose a échoué. Vérifiez le moteur et la disponibilité des images.'); process.exit(1) }
if (action === 'ps') {
  let rows
  try { rows = JSON.parse(result.stdout || '[]') } catch {
    try { rows = result.stdout.trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)) }
    catch { console.error('État des services indisponible.'); process.exit(1) }
  }
  if (!Array.isArray(rows)) rows = [rows]
  const services = new Set(['backend', 'harvester', 'database', 'redis', 'caddy', 'frontend'])
  const states = new Set(['running', 'exited', 'created', 'paused', 'restarting', 'dead', 'stopped'])
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const service = row.Service ?? row.service, state = String(row.State ?? row.state ?? '').toLowerCase()
    if (services.has(service) && states.has(state)) console.log(service + ' ' + state)
  }
  if (!rows.length) console.log('Aucun service.')
}
console.log('Commande Compose terminée.')
