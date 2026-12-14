import { expect, test, type APIRequestContext } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { API } from '../helpers'
import { cleanupP55Stories } from '../helpers-p55-story-cleanup'
import { listP55Stories } from '../helpers-p55-story-api'
import { assertP52Status } from '../helpers-p52-cleanup'
import { issueP52Token, revokeP52Token } from '../helpers-p52-token-api'
import { provisionP55Stories } from '../helpers-p55-story-provision'
import type { P55StoryDemo } from '../helpers-p55-story-types'

test('visitor publishes a photo Story from the social site and the tray refreshes', async ({ page, request }) => {
  test.setTimeout(180_000)
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  const caption = `P56 UI story ${suffix}`
  let demo: P55StoryDemo | undefined
  let cleanupToken: Awaited<ReturnType<typeof issueP52Token>> | undefined
  let mediaBefore = new Set<string>()
  try {
    demo = await provisionP55Stories(request, suffix)
    mediaBefore = new Set([demo.main.mediaId, ...(demo.main.storyMediaIds ?? [])])
    cleanupToken = await issueP52Token(`P56 media cleanup ${suffix}`, ['media:read', 'media:write'], [demo.main.id])
    expect([...cleanupToken.scopes].sort()).toEqual(['media:read', 'media:write'])
    expect(cleanupToken.allowedSiteIds).toEqual([demo.main.id])
    mediaBefore = await listP56MediaIds(request, demo.main.slug, cleanupToken.token)
    await page.addInitScript(({ slug, jwt }) => sessionStorage.setItem(`rs:visitor-jwt:${slug}`, jwt), { slug: demo.main.slug, jwt: demo.actors.viewer.jwt })
    await page.goto(`/s/${demo.main.slug}`)
    const chooserReady = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Ajouter une story photo' }).click()
    await (await chooserReady).setFiles({ name: 'p56-story.png', mimeType: 'image/png', buffer: await readFile(resolve(process.cwd(), 'e2e/assets/p12-neutral-photo.png')) })
    await expect(page.getByRole('img', { name: 'Aperçu de la photo sélectionnée' })).toBeVisible()
    await page.getByLabel('Légende de la story').fill(caption)
    await page.getByRole('button', { name: 'Publier la story' }).click()
    await expect(page.getByText('Story publiée. Elle expirera dans 24 heures.')).toBeVisible()
    const created = (await listP55Stories(request, demo.main.slug, demo.actors.viewer.jwt)).find(item => item.caption === caption)
    expect(created).toMatchObject({ authorId: demo.actors.viewer.id, author: demo.actors.viewer.username, isOwn: true })
    expect(created?.media).toMatch(new RegExp(`^/api/v1/public/${demo.main.slug}/social/stories/${created?.id}/media\\?sig=[a-f0-9]{64}$`, 'i'))
    await expect(page.getByRole('button', { name: `Voir les stories de @${demo.actors.viewer.username}` })).toBeVisible()
  } finally {
    if (demo) { try { await removeP56Upload(request, demo, caption, cleanupToken?.token, mediaBefore) } finally { try { if (cleanupToken) await revokeP52Token(cleanupToken.id) } finally { await cleanupP55Stories(request, demo) } } }
  }
})
async function listP56MediaIds(request: APIRequestContext, slug: string, token: string) {
  const response = await request.get(`${API}/api/v1/cms/${slug}/media?limit=200`, { headers: { authorization: `Bearer ${token}` } })
  await assertP52Status(response, 200, 'P56 media inventory')
  const payload = await response.json() as { items?: unknown }
  if (!Array.isArray(payload.items) || payload.items.some(item => !item || typeof item !== 'object' || !('id' in item) || typeof item.id !== 'string')) throw new Error('P56 media inventory must contain item IDs.')
  return new Set((payload.items as { id: string }[]).map(item => item.id))
}
async function removeP56Upload(request: APIRequestContext, demo: P55StoryDemo, caption: string, token?: string, mediaBefore = new Set<string>()) {
  const headers = { authorization: `Bearer ${demo.actors.viewer.jwt}` }, base = `${API}/api/v1/public/${demo.main.slug}/social/stories`
  const stories = (await listP55Stories(request, demo.main.slug, demo.actors.viewer.jwt)).filter(item => item.authorId === demo.actors.viewer.id && item.caption === caption)
  for (const story of stories) await assertP52Status(await request.delete(`${base}/${story.id}`, { headers }), 200, 'P56 story cleanup')
  if (!token) throw new Error('P56 scoped media cleanup token is unavailable.')
  const current = await listP56MediaIds(request, demo.main.slug, token), createdIds = [...current].filter(id => !mediaBefore.has(id))
  if (stories.length && createdIds.length !== 1) throw new Error(`P56 expected one new photo media ID; found ${createdIds.length}.`)
  for (const id of createdIds) await assertP52Status(await request.delete(`${API}/api/v1/cms/${demo.main.slug}/media/${id}`, { headers: { authorization: `Bearer ${token}` } }), 200, 'P56 media cleanup')
}
