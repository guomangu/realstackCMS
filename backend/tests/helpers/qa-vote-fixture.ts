import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { InMemoryQaStore } from '../../src/cms/qa/qa-store.js'
import { createQaRouter } from '../../src/routes/cms-qa-routes.js'
import { registerErrorHandlers } from '../../src/lib/errors.js'
import { createMemoryStores } from './memory-stores.js'

export async function createQaVoteFixture() {
  const sites = createMemoryStores().sites, store = new InMemoryQaStore(), forwarded = [] as string[]
  const site = await sites.create({ slug: `p67-vote-${randomUUID()}`, name: 'P67 vote fixture' })
  const question = await store.createQuestion({ id: randomUUID(), siteId: site.id, title: 'P67', body: 'Vote?', authorEmail: 'qa@example.test' })
  const answer = await store.addAnswer({ id: randomUUID(), siteId: site.id, questionId: question.id, body: 'Yes', authorEmail: 'qa@example.test', votesCount: 0 })
  const app = new Hono()
  app.get('/_p67/health', (c) => c.text('ok'))
  app.use('*', async (c, next) => { if (c.req.path.endsWith('/vote')) forwarded.push(c.req.header('x-forwarded-for') ?? ''); await next() })
  registerErrorHandlers(app); app.route('/', createQaRouter({ store, sites }))
  return { app, store, site, question, answer, forwarded, votePath: `/api/v1/render/${site.slug}/qa/answers/${answer.id}/vote` }
}
