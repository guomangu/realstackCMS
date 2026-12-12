import type { Hono } from 'hono'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { slugifyHandle } from '../cms/documents/public-doc-summary.js'
import { CommentBody, createSocialInteractionContext } from './cms-public-social-helpers.js'

export function mountPublicSocialPostRoutes(router: Hono, deps: PublicSocialInteractionDeps): void {
  const ctx = createSocialInteractionContext(deps), base = '/api/v1/public/:siteSlug/social/posts/:entityUid/:documentId'
  router.get(base, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, false)
    const entityUid = c.req.param('entityUid'), doc = await ctx.document(site.id, entityUid, c.req.param('documentId'))
    const state = await deps.store.getPostState(site.id, entityUid, doc.id, viewer?.id)
    return c.json({ ...state, likes: ctx.baseLikes(doc.data.likes) + state.likes })
  })
  router.post(`${base}/like`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const entityUid = c.req.param('entityUid'), doc = await ctx.document(site.id, entityUid, c.req.param('documentId'))
    const state = await deps.store.setLike(site.id, viewer!.id, entityUid, doc.id, true)
    return c.json({ liked: true, likes: ctx.baseLikes(doc.data.likes) + state.likes, commentsCount: state.commentsCount })
  })
  router.delete(`${base}/like`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const entityUid = c.req.param('entityUid'), doc = await ctx.document(site.id, entityUid, c.req.param('documentId'))
    const state = await deps.store.setLike(site.id, viewer!.id, entityUid, doc.id, false)
    return c.json({ liked: false, likes: ctx.baseLikes(doc.data.likes) + state.likes, commentsCount: state.commentsCount })
  })
  router.get(`${base}/comments`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, false)
    const entityUid = c.req.param('entityUid'), doc = await ctx.document(site.id, entityUid, c.req.param('documentId'))
    const approved = await deps.store.listComments(site.id, entityUid, doc.id, { status: 'approved', limit: 100 })
    const ownPending = viewer ? await deps.store.listComments(site.id, entityUid, doc.id, { status: 'pending', authorId: viewer.id, limit: 100 }) : []
    return c.json({ items: [...approved, ...ownPending].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)) })
  })
  router.post(`${base}/comments`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const entityUid = c.req.param('entityUid'), doc = await ctx.document(site.id, entityUid, c.req.param('documentId'))
    const { body } = CommentBody.parse(await c.req.json().catch(() => ({})))
    const authorName = viewer!.username?.trim() || 'Membre', authorHandle = viewer!.username ? (slugifyHandle(viewer!.username) || null) : null
    const comment = await deps.store.createComment({ siteId: site.id, entityUid, documentId: doc.id, authorId: viewer!.id, authorName, authorHandle, body })
    return c.json({ comment, pending: true }, 201)
  })
}
