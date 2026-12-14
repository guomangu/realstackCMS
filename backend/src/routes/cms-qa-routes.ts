import { createHash, randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { QaStore } from '../cms/qa/qa-store.js'
import { ApiError } from '../lib/errors.js'

export function createQaRouter(deps: { store: QaStore; sites: SiteStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const site = async (slug: string) => {
    const found = await deps.sites.findBySlug(slug)
    if (!found) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return found
  }
  const mapStoreError = (error: unknown): never => {
    const code = error instanceof Error ? error.message : ''
    if (code === 'QA_QUESTION_NOT_FOUND') throw new ApiError(404, 'QUESTION_NOT_FOUND', 'Question introuvable.')
    if (code === 'QA_ANSWER_NOT_FOUND') throw new ApiError(404, 'ANSWER_NOT_FOUND', 'Réponse introuvable.')
    if (code === 'QA_DUPLICATE_VOTE') throw new ApiError(409, 'DUPLICATE_VOTE', 'Vote déjà enregistré.')
    throw error
  }

  router.get('/api/v1/admin/sites/:siteSlug/qa/questions', async (c) => {
    await auth.authorize(c, 'sites:read')
    return c.json({ items: await deps.store.listQuestions((await site(c.req.param('siteSlug'))).id) })
  })
  router.get('/api/v1/render/:siteSlug/qa', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const items = await deps.store.listQuestions(currentSite.id)
    return c.json({ items: items.map((question) => ({ ...question, answers: [] })) })
  })
  router.post('/api/v1/render/:siteSlug/qa/questions', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const body = z.object({ title: z.string(), body: z.string(), authorEmail: z.string().email() }).parse(await c.req.json())
    return c.json(await deps.store.createQuestion({ id: randomUUID(), siteId: currentSite.id, ...body }), 201)
  })
  router.post('/api/v1/render/:siteSlug/qa/questions/:id/answers', async (c) => {
    const currentSite = await site(c.req.param('siteSlug')), questionId = c.req.param('id')
    const body = z.object({ body: z.string(), authorEmail: z.string().email() }).parse(await c.req.json())
    if (!await deps.store.getQuestionById(currentSite.id, questionId)) throw new ApiError(404, 'QUESTION_NOT_FOUND', 'Question introuvable.')
    try { return c.json(await deps.store.addAnswer({ id: randomUUID(), siteId: currentSite.id, questionId, ...body, votesCount: 0 }), 201) }
    catch (error) { return mapStoreError(error) }
  })
  router.post('/api/v1/render/:siteSlug/qa/answers/:id/vote', async (c) => {
    const currentSite = await site(c.req.param('siteSlug')), answerId = c.req.param('id')
    if (!await deps.store.getAnswerById(currentSite.id, answerId)) throw new ApiError(404, 'ANSWER_NOT_FOUND', 'Réponse introuvable.')
    const voterHash = createHash('sha256').update(c.req.header('x-forwarded-for') || 'unknown').digest('hex')
    try { return c.json(await deps.store.voteAnswer(currentSite.id, answerId, voterHash, 1)) }
    catch (error) { return mapStoreError(error) }
  })
  router.post('/api/v1/admin/sites/:siteSlug/qa/questions/:id/accept', async (c) => {
    await auth.authorize(c, 'sites:write')
    const currentSite = await site(c.req.param('siteSlug')), body = z.object({ answerId: z.string() }).parse(await c.req.json())
    const question = await deps.store.acceptAnswer(currentSite.id, c.req.param('id'), body.answerId)
    if (!question) throw new ApiError(404, 'QUESTION_NOT_FOUND', 'Question introuvable.')
    return c.json(question)
  })
  return router
}
