import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { auditHygieneCommand } from '../src/commands/audit-hygiene.mjs'
import { auditWikiHistoryCommand } from '../src/commands/audit.mjs'

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))

test('hygiene audit scans code files offline and rejects out-of-bound paths', async () => {
  const report = await auditHygieneCommand({ cwd: repoRoot, dir: 'packages/cli/src/commands', max: 100 })
  assert.equal(report.ok, true)
  assert.ok(report.checked > 0)
  assert.deepEqual(report.violations, [])
  const all = await auditHygieneCommand({ cwd: repoRoot })
  assert.equal(all.ok, true)
  assert.deepEqual(all.violations, [])
  await assert.rejects(auditHygieneCommand({ cwd: repoRoot, dir: 'docs' }), /approved code folders/)
})
test('wiki history uses render site route and encoded slug', async () => {
  let called
  const client = { get: async (path) => { called = path; return [] } }
  await auditWikiHistoryCommand({ client, config: { siteSlug: 'docs site' }, slug: 'guide/intro' })
  assert.equal(called, '/api/v1/render/docs%20site/wiki-history/guide%2Fintro')
})
