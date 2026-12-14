import type { APIRequestContext, APIResponse } from '@playwright/test'
import { API } from './helpers'
import { issueP52Token, p52Request, revokeP52Token } from './helpers-p52-token-api'
import { assertP52Status } from './helpers-p52-cleanup'
import { cleanupP55Stories } from './helpers-p55-story-cleanup'
import { createP55Story, expireP55Story, registerP55Visitor, uploadP55Photo } from './helpers-p55-story-api'
import type { P55StoryDemo } from './helpers-p55-story-types'

const scopes = ['blueprint:apply', 'schema:read', 'media:read', 'media:write', 'content:read', 'content:write', 'content:publish']
export async function provisionP55Stories(request: APIRequestContext, suffix: string): Promise<P55StoryDemo> {
  const demo: Partial<P55StoryDemo> & { suffix: string; main: P55StoryDemo['main']; foreign: P55StoryDemo['foreign']; stories: P55StoryDemo['stories'] } = {
    suffix, main: { slug: `p55-stories-${suffix}`, id: '', mediaId: '' }, foreign: { slug: `p55-outside-${suffix}`, id: '', mediaId: '' }, stories: {},
  }
  let creator: Awaited<ReturnType<typeof issueP52Token>> | undefined
  try {
    creator = await issueP52Token(`P55 sites ${suffix}`, ['site:write'])
    const main = demo.main, foreign = demo.foreign
    for (const site of [main, foreign]) {
      const made = await p52Request(request, creator.token, '/api/v1/admin/sites', 'POST', { slug: site.slug, name: site.slug, defaultLocale: 'fr', locales: ['fr'], status: 'published' })
      await assertP52Status(made, 201, 'P55 site creation'); site.id = (await made.json() as { id: string }).id
    }
    const agent = await issueP52Token(`P55 scoped CMS ${suffix}`, scopes, [main.id, foreign.id]); demo.agent = agent
    if ([...agent.scopes].sort().join(',') !== [...scopes].sort().join(',') || [...(agent.allowedSiteIds ?? [])].sort().join(',') !== [main.id, foreign.id].sort().join(',')) throw new Error('P55 agent token scopes or site allowlist are not exact.')
    for (const site of [main, foreign]) await assertP52Status(await p52Request(request, agent.token, '/api/v1/ai/blueprint/macro', 'POST', { site: { slug: site.slug, name: site.slug }, recipes: ['social-community'] }, { 'Idempotency-Key': site.slug }), 201, 'P55 social recipe')
    const actors = {
      viewer: await registerP55Visitor(request, main.slug, `viewer-${suffix}`),
      followed: await registerP55Visitor(request, main.slug, `followed-${suffix}`),
      stranger: await registerP55Visitor(request, main.slug, `stranger-${suffix}`),
      foreign: await registerP55Visitor(request, foreign.slug, `foreign-${suffix}`),
    }
    demo.actors = actors
    main.mediaId = await uploadP55Photo(request, main.slug, agent.token, 'P55 viewer photo')
    foreign.mediaId = await uploadP55Photo(request, foreign.slug, agent.token, 'P55 foreign photo')
    await assertP52Status(await request.post(`${API}/api/v1/public/${main.slug}/social/profiles/${actors.followed.username}/follow`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } }), 200, 'P55 follow')
    demo.stories = await createP55StorySet(request, demo)
    await revokeP52Token(creator.id); creator = undefined
    return demo as P55StoryDemo
  } catch (error) {
    try { await cleanupP55Stories(request, { ...demo, creator }) } catch (cleanupError) { throw new AggregateError([error, cleanupError], 'P55 setup and rollback failed.') }
    throw error
  } finally { if (creator) await revokeP52Token(creator.id) }
}
async function createP55StorySet(request: APIRequestContext, demo: Partial<P55StoryDemo> & { main: P55StoryDemo['main']; foreign: P55StoryDemo['foreign'] }) {
  const main = demo.main, foreign = demo.foreign, actors = demo.actors!, agent = demo.agent!
  const story = async (site: P55StoryDemo['main'], jwt: string, mediaId: string, extra = {}) => {
    const before = await listP55MediaIds(request, agent.token, site.slug)
    let response: APIResponse | undefined, failure: unknown, failed = false
    try { response = await createP55Story(request, site.slug, jwt, mediaId, extra) }
    catch (error) { failed = true; failure = error }
    const after = await listP55MediaIds(request, agent.token, site.slug)
    site.storyMediaIds = [...new Set([...(site.storyMediaIds ?? []), ...[...after].filter((id) => !before.has(id))])]
    if (failed) throw failure
    if (!response) throw new Error('P55 story creation returned no response.')
    await assertP52Status(response, 201, 'P55 story creation')
    return ((await response.json()) as { story: { id: string } }).story.id
  }
  const own = await story(main, actors.viewer.jwt, main.mediaId, { caption: 'Viewer story' })
  const followed = await story(main, actors.followed.jwt, main.mediaId)
  const stranger = await story(main, actors.stranger.jwt, main.mediaId)
  const foreignStory = await story(foreign, actors.foreign.jwt, foreign.mediaId)
  const expiring = await story(main, actors.viewer.jwt, main.mediaId, { caption: 'Expires through CMS API' })
  const expired = await expireP55Story(request, agent.token, main.slug, expiring, main.mediaId, actors.viewer.id, actors.viewer.username)
  return { own, followed, stranger, foreign: foreignStory, expired }
}
async function listP55MediaIds(request: APIRequestContext, token: string, slug: string) {
  const response = await p52Request(request, token, `/api/v1/cms/${slug}/media?limit=200`)
  await assertP52Status(response, 200, 'P55 media inventory')
  const body = await response.json() as { items?: unknown }
  if (!Array.isArray(body.items) || body.items.some((item) => !item || typeof item !== 'object' || !('id' in item) || typeof item.id !== 'string')) throw new Error('P55 media inventory must contain item IDs.')
  return new Set((body.items as { id: string }[]).map((item) => item.id))
}
