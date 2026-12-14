import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { InMemoryQaStore } from '../src/cms/qa/qa-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createScopedTokenAuth } from './cms-tenant-scope.support.js'
import { createQaRouter } from '../src/routes/cms-qa-routes.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

test('Q&A scopes parent, answer vote, and acceptance to the requested site', async () => {
  const sites = createMemoryStores().sites, store = new InMemoryQaStore(), scoped = createScopedTokenAuth(['sites:read', 'sites:write'])
  const siteA = await sites.create({ slug: 'qa-a', name: 'A' }), siteB = await sites.create({ slug: 'qa-b', name: 'B' })
  scoped.setSites(sites); scoped.allowedSiteIds.push(siteA.id)
  const app = new Hono(); registerErrorHandlers(app); app.route('/', createQaRouter({ store, sites, authorizer: scoped.authorizer }))
  const questionA = await store.createQuestion({ id: randomUUID(), siteId: siteA.id, title: 'A', body: 'A?', authorEmail: 'a@example.test' })
  const questionB = await store.createQuestion({ id: randomUUID(), siteId: siteB.id, title: 'B', body: 'B?', authorEmail: 'b@example.test' })
  const answerB = await store.addAnswer({ id: randomUUID(), siteId: siteB.id, questionId: questionB.id, body: 'B answer', authorEmail: 'b@example.test', votesCount: 0 })
  const before = store.answers.length, auth = { authorization: `Bearer ${scoped.token}`, 'content-type': 'application/json' }
  const crossParent = await app.request(`/api/v1/render/qa-a/qa/questions/${questionB.id}/answers`, { method: 'POST', headers: auth, body: JSON.stringify({ body: 'orphan', authorEmail: 'x@example.test' }) })
  assert.equal(crossParent.status, 404); assert.equal((await crossParent.json() as { error: { code: string } }).error.code, 'QUESTION_NOT_FOUND'); assert.equal(store.answers.length, before)
  await assert.rejects(store.addAnswer({ id: randomUUID(), siteId: siteA.id, questionId: questionB.id, body: 'orphan', authorEmail: 'x@example.test', votesCount: 0 }), /QA_QUESTION_NOT_FOUND/)
  await assert.rejects(store.voteAnswer(siteA.id, answerB.id, 'voter-a', 1), /QA_ANSWER_NOT_FOUND/)
  assert.equal(await store.acceptAnswer(siteA.id, questionB.id, answerB.id), null)
  assert.equal(answerB.votesCount, 0); assert.equal(store.votes.size, 0)
  const crossVote = await app.request(`/api/v1/render/qa-a/qa/answers/${answerB.id}/vote`, { method: 'POST' })
  const unknownVote = await app.request(`/api/v1/render/qa-a/qa/answers/${randomUUID()}/vote`, { method: 'POST' })
  assert.equal(crossVote.status, 404); assert.equal((await crossVote.json() as { error: { code: string } }).error.code, 'ANSWER_NOT_FOUND')
  assert.equal(unknownVote.status, 404); assert.equal((await unknownVote.json() as { error: { code: string } }).error.code, 'ANSWER_NOT_FOUND'); assert.equal(store.votes.size, 0); assert.equal(answerB.votesCount, 0)
  const answer = await app.request(`/api/v1/render/qa-a/qa/questions/${questionA.id}/answers`, { method: 'POST', headers: auth, body: JSON.stringify({ body: 'A answer', authorEmail: 'a@example.test' }) })
  assert.equal(answer.status, 201); const own = await answer.json() as { id: string }
  assert.equal((await app.request(`/api/v1/render/qa-a/qa/answers/${own.id}/vote`, { method: 'POST' })).status, 200)
  const acceptB = await app.request(`/api/v1/admin/sites/qa-a/qa/questions/${questionB.id}/accept`, { method: 'POST', headers: auth, body: JSON.stringify({ answerId: answerB.id }) })
  assert.equal(acceptB.status, 404); assert.equal(questionB.acceptedAnswerId, undefined)
  const acceptA = await app.request(`/api/v1/admin/sites/qa-a/qa/questions/${questionA.id}/accept`, { method: 'POST', headers: auth, body: JSON.stringify({ answerId: own.id }) })
  assert.equal(acceptA.status, 200); assert.equal(questionA.acceptedAnswerId, own.id)
})
