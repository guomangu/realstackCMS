import type { APIRequestContext } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { API } from './helpers'
import { issueP52Token, p52Request, revokeP52Token, P52_AGENT_SCOPES } from './helpers-p52-token-api'
import { assertP52Status, cleanupP52Instagram as cleanup, revokeP52AndAssert401 } from './helpers-p52-cleanup'
import { createP53FeedDraft, publishP53FeedPost, type P53FeedPost } from './helpers-p53-following-api'
import { assertP54RecipeHasNoForumSeeds } from './helpers-p54-recipe-api'

const photo = resolve(process.cwd(), 'e2e/assets/p12-neutral-photo.png')
const password = 'P52-Visitor-Password-2026'
export type P52Demo = { slug: string; siteId: string; title: string; hashtag: string; postSlug: string; postId: string; mediaId: string; filename: string; author: { id: string; email: string; handle: string }; otherAuthor: { id: string; email: string; handle: string }; visitor: { id: string; email: string; handle: string }; followingPosts: { included: P53FeedPost[]; excluded: P53FeedPost }; password: string; startedAt: number }
const status = assertP52Status
export async function registerP52Admin(request: APIRequestContext) {
  const email = process.env.P10_ADMIN_EMAIL, adminPassword = process.env.P10_ADMIN_PASSWORD
  if (!email || !adminPassword) throw new Error('P52 requires P10 admin credentials in the local test environment.')
  const state = await request.get(`${API}/api/v1/auth/status`)
  await status(state, 200, 'admin status')
  if ((await state.json() as { registrationOpen: boolean }).registrationOpen) {
    const registered = await request.post(`${API}/api/v1/auth/register`, { data: { email, displayName: 'P52 Review Admin', password: adminPassword } })
    await status(registered, 201, 'first admin registration')
  } else {
    const loggedIn = await request.post(`${API}/api/v1/auth/login`, { data: { email, password: adminPassword } })
    await status(loggedIn, 200, 'admin login check')
  }
  return { email, password: adminPassword }
}
async function registerVisitor(request: APIRequestContext, slug: string, handle: string) {
  const email = `${handle}@realstack.test`
  const result = await request.post(`${API}/api/v1/public/${slug}/auth/register`, { data: { email, username: handle, password } })
  await status(result, 201, 'visitor registration')
  const user = (await result.json() as { user: { id: string } }).user
  return { id: user.id, email, handle }
}
export async function seedP52Instagram(request: APIRequestContext, suffix: string): Promise<P52Demo> {
  const slug = `p52-instagram-${suffix}`, postSlug = `photo-${suffix}`, title = `Photo P52 ${suffix}`, hashtag = `photo${suffix.replace(/-/g, '')}`, filename = `p52-${suffix}.png`
  const authorHandle = `auteur-${suffix}`, otherAuthorHandle = `auteur-autre-${suffix}`, visitorHandle = `visiteur-${suffix}`
  const siteToken = await issueP52Token(`P52 create site ${suffix}`, ['site:write'])
  let agent: Awaited<ReturnType<typeof issueP52Token>> | undefined, siteRevoked = false
  const demo: Partial<P52Demo> = { slug, postSlug, title, hashtag, filename, password }
  let result: P52Demo | undefined, setupError: unknown
  try {
    const startedAt = performance.now()
    const created = await p52Request(request, siteToken.token, '/api/v1/admin/sites', 'POST', { slug, name: `Instagram P52 ${suffix}`, defaultLocale: 'fr', locales: ['fr'], status: 'published' })
    await status(created, 201, 'site creation')
    demo.siteId = (await created.json() as { id: string }).id
    await revokeP52Token(siteToken.id); siteRevoked = true
    await assertP52Status(await p52Request(request, siteToken.token, '/api/v1/admin/sites', 'POST', { slug, name: 'must not be created' }), 401, 'revoked site token')
    agent = await issueP52Token(`P52 agent ${suffix}`, P52_AGENT_SCOPES, [demo.siteId])
    if ([...agent.scopes].sort().join(',') !== [...P52_AGENT_SCOPES].sort().join(',')) throw new Error('P52 agent token scopes differ from the required exact set.')
    if (agent.allowedSiteIds?.length !== 1 || agent.allowedSiteIds[0] !== demo.siteId) throw new Error('P52 agent token site allowlist is not exact.')
    const macro = await p52Request(request, agent.token, '/api/v1/ai/blueprint/macro', 'POST', { site: { slug, name: `Instagram P52 ${suffix}` }, recipes: ['social-community'] }, { 'Idempotency-Key': slug })
    await status(macro, 201, 'social recipe blueprint')
    await assertP54RecipeHasNoForumSeeds(request, agent.token, slug)
    const schema = await p52Request(request, agent.token, `/api/v1/admin/sites/${slug}/entity-types`)
    await status(schema, 200, 'recipe schema read')
    const entities = (await schema.json() as { items: { uid: string }[] }).items
    if (!entities.some((entity) => entity.uid === 'post') || !entities.some((entity) => entity.uid === 'comment')) throw new Error('Social recipe schema is incomplete.')
    const author = await registerVisitor(request, slug, authorHandle), otherAuthor = await registerVisitor(request, slug, otherAuthorHandle), visitor = await registerVisitor(request, slug, visitorHandle)
    demo.author = author; demo.otherAuthor = otherAuthor; demo.visitor = visitor
    const upload = await request.post(`${API}/api/v1/cms/${slug}/media`, { headers: { authorization: `Bearer ${agent.token}` }, multipart: { file: { name: filename, mimeType: 'image/png', buffer: await readFile(photo) }, alt: title } })
    await status(upload, 201, 'photo upload')
    const uploaded = await upload.json() as { id: string }
    demo.mediaId = uploaded.id
    const doc = await p52Request(request, agent.token, `/api/v1/cms/${slug}/post`, 'POST', { data: { title, body: `Photo publiée via API #${hashtag} ${suffix}`, author: authorHandle, media: demo.mediaId }, slug: postSlug, status: 'draft' })
    await status(doc, 201, 'draft creation')
    const photoDraft = await doc.json() as { id: string; createdAt: string }
    demo.postId = photoDraft.id
    const laterDraft = await createP53FeedDraft(request, agent.token, slug, `suivi-${suffix}`, `Publication suivie ${suffix}`, authorHandle, uploaded.id)
    const excludedDraft = await createP53FeedDraft(request, agent.token, slug, `autre-${suffix}`, `Publication non suivie ${suffix}`, otherAuthorHandle, uploaded.id)
    const later = await publishP53FeedPost(request, agent.token, slug, laterDraft)
    const excluded = await publishP53FeedPost(request, agent.token, slug, excludedDraft)
    const photoPost = await publishP53FeedPost(request, agent.token, slug, { ...photoDraft, slug: postSlug, title })
    const userPosts = [photoPost, later, excluded]
    if (new Set(userPosts.map(post => post.createdAt)).size !== 3 || new Set(userPosts.map(post => post.publishedAt)).size !== 3) throw new Error('Following fixture requires distinct creation and publication timestamps.')
    if (Date.parse(photoPost.createdAt) >= Date.parse(later.createdAt) || Date.parse(photoPost.publishedAt) <= Date.parse(later.publishedAt)) throw new Error('Following fixture must distinguish publication order from creation order.')
    demo.followingPosts = { included: [photoPost, later], excluded }
    await status(await p52Request(request, agent.token, `/api/v1/cms/${slug}/media/${demo.mediaId}`), 200, 'photo read')
    await status(await p52Request(request, agent.token, `/api/v1/cms/${slug}/post?status=published`), 200, 'published post read')
    demo.startedAt = startedAt
    result = demo as P52Demo
  } catch (error) { setupError = error }
  const failures: unknown[] = []
  if (!siteRevoked) try { await revokeP52AndAssert401(request, siteToken, '/api/v1/admin/sites', 'POST', { slug, name: 'must not be created' }) } catch (error) { failures.push(error) }
  if (agent) try { await revokeP52AndAssert401(request, agent, `/api/v1/admin/sites/${slug}/entity-types`, 'GET') } catch (error) { failures.push(error) }
  if (setupError || failures.length) {
    if (setupError) failures.unshift(setupError)
    try { await cleanup(request, demo) } catch (error) { failures.push(error) }
    throw new AggregateError(failures, 'P52 setup, token revocation, or cleanup failed.')
  }
  return result as P52Demo
}
export { cleanup as cleanupP52Instagram }
