import assert from 'node:assert/strict'
import test from 'node:test'
import { createQaVoteFixture } from './helpers/qa-vote-fixture.js'

test('public vote API rejects a repeated in-memory voter without incrementing twice', async () => {
  const fixture = await createQaVoteFixture(), headers = { 'x-forwarded-for': '198.51.100.67' }
  const first = await fixture.app.request(fixture.votePath, { method: 'POST', headers })
  const duplicate = await fixture.app.request(fixture.votePath, { method: 'POST', headers })
  assert.equal(first.status, 200); assert.equal((await first.json() as { votesCount: number }).votesCount, 1)
  assert.equal(duplicate.status, 409); assert.equal((await duplicate.json() as { error: { code: string } }).error.code, 'DUPLICATE_VOTE')
  assert.equal(fixture.store.votes.size, 1); assert.equal(fixture.answer.votesCount, 1)
})
