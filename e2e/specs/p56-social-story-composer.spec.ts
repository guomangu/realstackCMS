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
  try {
    demo = await provisionP55Stories(request, suffix)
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
    expect(created?.media).toMatch(/^\/api\/v1\/media\/[0-9a-f-]+\.png$/i)
    await expect(page.getByRole('button', { name: `Voir les stories de @${demo.actors.viewer.username}` })).toBeVisible()
  } finally {
    if (demo) { try { await removeP56Upload(request, demo, caption) } finally { await cleanupP55Stories(request, demo) } }
  }
})
async function removeP56Upload(request: APIRequestContext, demo: P55StoryDemo, caption: string) {
  const headers = { authorization: `Bearer ${demo.actors.viewer.jwt}` }, base = `${API}/api/v1/public/${demo.main.slug}/social/stories`
  const stories = (await listP55Stories(request, demo.main.slug, demo.actors.viewer.jwt)).filter(item => item.authorId === demo.actors.viewer.id && item.caption === caption)
  for (const story of stories) await assertP52Status(await request.delete(`${base}/${story.id}`, { headers }), 200, 'P56 story cleanup')
  if (!stories.length) return
  const token = await issueP52Token(`P56 media cleanup ${demo.suffix}`, ['media:read', 'media:write'], [demo.main.id])
  try {
    const scopes = Array.isArray(token.scopes) ? [...token.scopes].sort().join(',') : ''
    const sites = Array.isArray(token.allowedSiteIds) ? [...token.allowedSiteIds].sort().join(',') : ''
    if (scopes !== 'media:read,media:write' || sites !== demo.main.id) throw new Error('P56 cleanup token is not restricted to media read/write on the story site.')
    const response = await request.get(`${API}/api/v1/cms/${demo.main.slug}/media?limit=200`, { headers: { authorization: `Bearer ${token.token}` } })
    await assertP52Status(response, 200, 'P56 media listing')
    const payload = await response.json().catch(() => undefined) as unknown
    if (!payload || typeof payload !== 'object' || !('items' in payload) || !Array.isArray(payload.items)) throw new Error('P56 media listing response must contain an items array.')
    const items = payload.items as { id: string; url: string }[]
    if (items.some(item => !item || typeof item.id !== 'string' || typeof item.url !== 'string')) throw new Error('P56 media listing contains an invalid item.')
    for (const story of stories) {
      const media = items.find(item => item.url === story.media)
      if (!media) throw new Error(`P56 uploaded media for story ${story.id} was not found.`)
      await assertP52Status(await request.delete(`${API}/api/v1/cms/${demo.main.slug}/media/${media.id}`, { headers: { authorization: `Bearer ${token.token}` } }), 200, 'P56 media cleanup')
    }
  } finally {
    await revokeP52Token(token.id)
  }
}
