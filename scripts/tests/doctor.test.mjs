import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, copyFileSync, writeFileSync, readFileSync, symlinkSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
const source = resolve(import.meta.dirname, '../..')
const stub = `#!/bin/sh
name=\${0##*/}
printf '%s %s\\n' "$name" "$*" >> "$CALLS"
case "$name" in
  node) case "$1" in -p) printf '%s\\n' "$NODE_VERSION";; *) printf 'v%s\\n' "$NODE_VERSION";; esac ;;
  npm|npx) printf '10.9.4\\n'; exit "\${DEPS_STATUS:-0}" ;;
  git) printf 'git version 2.45.0\\n' ;;
  curl) exit 99 ;;
  podman|docker|podman-compose|docker-compose)
    case " $* " in
      *" context inspect "*) printf '%s\\n' "\${DOCKER_ENDPOINT:-unix:///var/run/docker.sock}" ;;
      *" info "*) exit "\${ENGINE_STATUS:-0}" ;;
      *) exit "\${COMPOSE_STATUS:-0}" ;;
    esac ;;
esac
`
function fixture(options = {}) {
  const root = mkdtempSync(join(tmpdir(), 'realstack-doctor-'))
  const bin = join(root, 'bin'), scripts = join(root, 'scripts'), home = join(root, 'home')
  for (const dir of [bin, scripts, home]) mkdirSync(dir, { recursive: true })
  copyFileSync(join(source, 'doctor.sh'), join(root, 'doctor.sh'))
  for (const name of readdirSync(join(source, 'scripts')).filter(x => x.endsWith('.sh'))) {
    copyFileSync(join(source, 'scripts', name), join(scripts, name))
  }
  writeFileSync(join(root, '.env'), 'AUTH_SECRET=$(printf executed > "$DOCTOR_SENTINEL")\n')
  writeFileSync(join(bin, 'stub'), stub, { mode: 0o755 })
  for (const name of ['node', 'npm', 'npx', 'git', 'curl', 'podman', 'docker', 'podman-compose', 'docker-compose']) symlinkSync('stub', join(bin, name))
  for (const name of ['bash', 'dirname', 'basename', 'grep', 'sed', 'awk', 'cut', 'head', 'tr', 'cat', 'uname', 'date', 'sort', 'wc', 'ls', 'readlink', 'realpath', 'env', 'find', 'stat']) {
    symlinkSync('/usr/bin/' + name, join(bin, name))
  }
  const calls = join(root, 'calls'), sentinel = join(root, 'sentinel')
  const env = { PATH: bin, HOME: home, CALLS: calls, DOCTOR_SENTINEL: sentinel,
    NODE_VERSION: '22.23.4', COMPOSE_CMD: 'docker compose', ...options }
  const run = (...args) => spawnSync('/bin/bash', args, { cwd: root, env, encoding: 'utf8' })
  return { root, run, calls: () => existsSync(calls) ? readFileSync(calls, 'utf8') : '',
    sentinel: () => existsSync(sentinel), close: () => rmSync(root, { recursive: true, force: true }) }
}
test('diagnostic local réussi sans lire .env ni lancer de service', () => {
  const f = fixture()
  try {
    for (const script of ['doctor.sh', 'scripts/doctor-engine.sh']) assert.equal(f.run('-n', script).status, 0)
    const result = f.run('doctor.sh')
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stdout, /Aucun blocage/)
    assert.equal(f.sentinel(), false)
    assert.match(f.calls(), /docker --host unix:\/\/\/var\/run\/docker.sock info/)
    assert.doesNotMatch(f.calls(), /curl |sudo |compose up|compose build|npm ci/)
    assert.doesNotMatch(result.stdout + result.stderr, /AUTH_SECRET|executed/)
  } finally { f.close() }
})
test('applique les limites de version Node Expo SDK 58', () => {
  for (const [version, expected] of [['22.12.0', 1], ['22.13.0', 0], ['24.2.0', 1],
    ['24.3.0', 0], ['25.0.0', 1], ['26.0.0', 0], ['27.0.0', 0], ['invalid', 1]]) {
    const f = fixture({ NODE_VERSION: version })
    try {
      const result = f.run('doctor.sh')
      assert.equal(result.status, expected, version + ': ' + result.stdout + result.stderr)
    } finally { f.close() }
  }
})
test('refuse les surcharges distantes et commandes Compose libres avant tout appel moteur', () => {
  for (const options of [{ DOCKER_HOST: 'tcp://remote.invalid:2375' }, { CONTAINER_HOST: 'ssh://remote.invalid' }, { COMPOSE_CMD: 'sh -c danger' }]) {
    const f = fixture(options)
    try {
      const result = f.run('doctor.sh')
      assert.equal(result.status, 1, JSON.stringify(options))
      assert.doesNotMatch(f.calls(), /^(docker|podman)(?:-compose)? /m)
      assert.doesNotMatch(result.stdout + result.stderr, /remote\.invalid|danger/)
    } finally { f.close() }
  }
})
test('refuse un contexte Docker réseau et signale un moteur local indisponible', () => {
  for (const options of [{ DOCKER_ENDPOINT: 'ssh://remote.invalid' }, { ENGINE_STATUS: '1' }]) {
    const f = fixture(options)
    try {
      const result = f.run('doctor.sh')
      assert.equal(result.status, 1)
      assert.match(result.stdout, /BLOQUANT/)
      assert.doesNotMatch(result.stdout + result.stderr, /remote\.invalid/)
      if (options.DOCKER_ENDPOINT) assert.doesNotMatch(f.calls(), /docker --host/)
    } finally { f.close() }
  }
})
test('sonde uniquement le moteur Podman local et signale son échec', () => {
  for (const status of ['0', '1']) {
    const f = fixture({ COMPOSE_CMD: 'podman-compose', ENGINE_STATUS: status })
    try {
      const result = f.run('doctor.sh')
      assert.equal(result.status, Number(status)); assert.match(f.calls(), /podman --remote=false info/)
      assert.doesNotMatch(f.calls(), /compose up|compose build|sudo /)
    } finally { f.close() }
  }
})
