import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { verifyVolumes } from '../../scripts/backup-prod-common.mjs'
import { emptyMedia } from '../../scripts/backup-prod-files.mjs'

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'p72-volume-test-')), data = join(root, 'data')
  mkdirSync(data)
  for (const dir of ['postgres', 'redis', 'media']) mkdirSync(join(data, dir))
  const engine = join(root, 'engine')
  writeFileSync(engine, `#!${process.execPath}\nconst v=JSON.parse(process.env.VOLUMES); const a=process.argv.slice(2);\n` +
    `if(a[0]==='volume'&&a[1]==='ls') console.log(Object.keys(v).join('\\n'));\n` +
    `else if(a[0]==='volume'&&a[1]==='inspect'&&v[a[2]]) console.log(JSON.stringify([v[a[2]]]));\n` +
    `else process.exit(1);\n`, { mode: 0o700 })
  const volumes: Record<string, unknown> = {}
  for (const dir of ['postgres', 'redis', 'media']) {
    volumes['qa_prod_' + (dir === 'postgres' ? 'postgres' : dir)] = {
      Driver: 'local', Options: { type: 'none', o: 'bind', device: join(data, dir) },
    }
  }
  const ctx = () => ({ data, engine, project: 'qa', env: { VOLUMES: JSON.stringify(volumes) } })
  return { data, volumes, ctx, cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

test('only restore accepts a not-yet-created media volume', () => {
  const f = fixture()
  try {
    delete f.volumes.qa_prod_media
    assert.throws(() => verifyVolumes(f.ctx()), /Container engine command failed/)
    assert.doesNotThrow(() => verifyVolumes(f.ctx(), { allowMissingMedia: true }))
    delete f.volumes.qa_prod_redis
    assert.throws(() => verifyVolumes(f.ctx(), { allowMissingMedia: true }), /Container engine command failed/)
  } finally { f.cleanup() }
})

test('restore rejects an existing media volume pointing elsewhere', () => {
  const f = fixture()
  try {
    f.volumes.qa_prod_media = { Driver: 'local', Options: { type: 'none', o: 'bind', device: join(f.data, 'redis') } }
    assert.throws(() => verifyVolumes(f.ctx(), { allowMissingMedia: true }), /source mismatch/)
  } finally { f.cleanup() }
})

test('media target must be canonical and empty before restoring', async () => {
  const f = fixture()
  try {
    delete f.volumes.qa_prod_media
    assert.equal(await emptyMedia(join(f.data, 'media')), true)
    writeFileSync(join(f.data, 'media', 'existing'), 'fixture')
    assert.equal(await emptyMedia(join(f.data, 'media')), false)
    rmSync(join(f.data, 'media'), { recursive: true })
    symlinkSync(join(f.data, 'redis'), join(f.data, 'media'))
    assert.throws(() => verifyVolumes(f.ctx(), { allowMissingMedia: true }), /canonical/)
  } finally { f.cleanup() }
})
