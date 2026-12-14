import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import test from 'node:test'
import { Hono } from 'hono'
import { PgQaStore } from '../src/cms/qa/qa-pg-store.js'
import type { SiteStore } from '../src/cms/admin/site-store.js'
import { closeDb, getDb, getSql } from '../src/db/client.js'
import { runMigrations } from '../src/db/migrate.js'
import { createQaRouter } from '../src/routes/cms-qa-routes.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

const enabled = Boolean(process.env.DATABASE_URL)
test('PostgreSQL vote API and store deduplicate one voter', { skip: !enabled && 'isolated DATABASE_URL required' }, async () => {
  await runMigrations(); const sql = getSql(), store = new PgQaStore(getDb()), siteId = randomUUID(), slug = `p67-vote-${randomUUID().replaceAll('-', '')}`
  const xff = '198.51.100.67', voterHash = createHash('sha256').update(xff).digest('hex')
  try {
    await sql`INSERT INTO cms_sites (id,slug,name) VALUES (${siteId},${slug},${slug})`
    const sites = { findBySlug: async (s: string) => s === slug ? { id: siteId, slug, name: slug } : null } as unknown as SiteStore
    const question = await store.createQuestion({ id: randomUUID(), siteId, title: 'P67', body: 'Vote?', authorEmail: 'qa@example.test' })
    const answer = await store.addAnswer({ id: randomUUID(), siteId, questionId: question.id, body: 'Yes', authorEmail: 'qa@example.test', votesCount: 0 })
    const app = new Hono(); registerErrorHandlers(app); app.route('/', createQaRouter({ store, sites }))
    const path = `/api/v1/render/${slug}/qa/answers/${answer.id}/vote`, headers = { 'x-forwarded-for': xff }
    const first = await app.request(path, { method: 'POST', headers }), duplicate = await app.request(path, { method: 'POST', headers })
    assert.equal(first.status, 200); assert.equal((await first.json() as { votesCount: number }).votesCount, 1)
    assert.equal(duplicate.status, 409); assert.equal((await duplicate.json() as { error: { code: string } }).error.code, 'DUPLICATE_VOTE')
    await assert.rejects(store.voteAnswer(siteId, answer.id, voterHash, 1), /QA_DUPLICATE_VOTE/)
    assert.equal((await store.getAnswerById(siteId, answer.id))?.votesCount, 1)
    const rows = await sql`SELECT count(*)::int AS n FROM cms_qa_votes WHERE site_id=${siteId} AND answer_id=${answer.id}`
    assert.equal(rows[0]?.n, 1)
  } finally {
    await sql`DELETE FROM cms_qa_votes WHERE site_id=${siteId}`; await sql`DELETE FROM cms_answers WHERE site_id=${siteId}`
    await sql`DELETE FROM cms_questions WHERE site_id=${siteId}`; await sql`DELETE FROM cms_sites WHERE id=${siteId}`
    await closeDb()
  }
})
