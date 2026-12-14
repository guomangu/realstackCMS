import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { closeDb, getDb, getSql } from '../src/db/client.js'
import { runMigrations } from '../src/db/migrate.js'
import { PgQaStore } from '../src/cms/qa/qa-pg-store.js'
import { PgTicketStore } from '../src/cms/tickets/ticket-pg-store.js'

const hasDb = Boolean(process.env.DATABASE_URL)
const hasCode = (code: string) => (error: unknown) => String(error).includes(code) || (error as { code?: string })?.code === code

test('PgQaStore/PgTicketStore preserve site isolation (isolated PostgreSQL)', { skip: !hasDb && 'DATABASE_URL requis (PostGIS compose.test.yaml)' }, async () => {
  await runMigrations(); const sql = getSql(), db = getDb(), qa = new PgQaStore(db), tickets = new PgTicketStore(db)
  const ids = [randomUUID(), randomUUID()], slugs = ids.map((id) => `p66-${id.replaceAll('-', '')}`)
  try {
    for (let i = 0; i < ids.length; i++) await sql`INSERT INTO cms_sites (id,slug,name) VALUES (${ids[i]},${slugs[i]},${slugs[i]})`
    const [a, b] = ids as [string, string]
    const qA = await qa.createQuestion({ id: randomUUID(), siteId: a, title: 'A', body: 'A?', authorEmail: 'a@example.test' })
    const qB = await qa.createQuestion({ id: randomUUID(), siteId: b, title: 'B', body: 'B?', authorEmail: 'b@example.test' })
    const answerA = await qa.addAnswer({ id: randomUUID(), siteId: a, questionId: qA.id, body: 'A answer', authorEmail: 'a@example.test', votesCount: 0 })
    const answerB = await qa.addAnswer({ id: randomUUID(), siteId: b, questionId: qB.id, body: 'B answer', authorEmail: 'b@example.test', votesCount: 0 })
    await assert.rejects(qa.addAnswer({ id: randomUUID(), siteId: a, questionId: qB.id, body: 'orphan', authorEmail: 'x@example.test', votesCount: 0 }), hasCode('QA_QUESTION_NOT_FOUND'))
    const orphanAnswers = await sql`SELECT count(*)::int AS n FROM cms_answers WHERE site_id=${a} AND question_id=${qB.id}`
    assert.equal(orphanAnswers[0]?.n, 0)
    assert.equal(await qa.getQuestionById(a, qB.id), null); assert.equal(await qa.getAnswerById(a, answerB.id), null)
    await assert.rejects(qa.voteAnswer(a, answerB.id, 'cross-voter', 1), hasCode('QA_ANSWER_NOT_FOUND'))
    await assert.rejects(qa.voteAnswer(a, randomUUID(), 'unknown-voter', 1), hasCode('QA_ANSWER_NOT_FOUND'))
    const foreignVotes = await sql`SELECT count(*)::int AS n FROM cms_qa_votes WHERE site_id=${a} AND answer_id=${answerB.id}`
    assert.equal(foreignVotes[0]?.n, 0); assert.equal((await qa.getAnswerById(b, answerB.id))?.votesCount, 0)
    await qa.voteAnswer(a, answerA.id, 'own-voter', 1)
    const ownVotes = await sql`SELECT count(*)::int AS n FROM cms_qa_votes WHERE site_id=${a} AND answer_id=${answerA.id}`
    assert.equal(ownVotes[0]?.n, 1)
    assert.equal((await qa.getAnswerById(a, answerA.id))?.votesCount, 1); assert.equal(await qa.acceptAnswer(a, qB.id, answerB.id), null)
    assert.equal((await qa.acceptAnswer(a, qA.id, answerA.id))?.acceptedAnswerId, answerA.id)
    const ticketA = await tickets.createTicket({ id: randomUUID(), siteId: a, ticketNumber: randomUUID(), customerEmail: 'a@example.test', subject: 'A', priority: 'normal', status: 'open', accessToken: randomUUID() })
    const ticketB = await tickets.createTicket({ id: randomUUID(), siteId: b, ticketNumber: randomUUID(), customerEmail: 'b@example.test', subject: 'B', priority: 'normal', status: 'open', accessToken: randomUUID() })
    assert.equal(await tickets.getTicketById(a, ticketB.id), null)
    await assert.rejects(tickets.addMessage({ id: randomUUID(), siteId: a, ticketId: ticketB.id, senderType: 'agent', body: 'orphan' }), hasCode('TICKET_NOT_FOUND'))
    const missingTicketId = randomUUID()
    await assert.rejects(tickets.addMessage({ id: randomUUID(), siteId: a, ticketId: missingTicketId, senderType: 'agent', body: 'missing' }), hasCode('TICKET_NOT_FOUND'))
    const orphanMessages = await sql`SELECT count(*)::int AS n FROM cms_ticket_messages WHERE site_id=${a} AND ticket_id=${ticketB.id}`
    const missingMessages = await sql`SELECT count(*)::int AS n FROM cms_ticket_messages WHERE site_id=${a} AND ticket_id=${missingTicketId}`
    assert.equal(orphanMessages[0]?.n, 0); assert.equal(missingMessages[0]?.n, 0); assert.equal((await tickets.listTickets(b)).find((t) => t.id === ticketB.id)?.status, 'open')
    assert.equal((await tickets.addMessage({ id: randomUUID(), siteId: a, ticketId: ticketA.id, senderType: 'agent', body: 'A reply' })).ticketId, ticketA.id)
  } finally {
    for (const id of ids) { await sql`DELETE FROM cms_qa_votes WHERE site_id=${id}`; await sql`DELETE FROM cms_answers WHERE site_id=${id}`; await sql`DELETE FROM cms_questions WHERE site_id=${id}`; await sql`DELETE FROM cms_ticket_messages WHERE site_id=${id}`; await sql`DELETE FROM cms_tickets WHERE site_id=${id}`; await sql`DELETE FROM cms_sites WHERE id=${id}` }
    await closeDb()
  }
})
