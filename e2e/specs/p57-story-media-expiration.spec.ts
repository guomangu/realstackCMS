import { expect, test } from '@playwright/test'
import { API } from '../helpers'
import { assertP52Status } from '../helpers-p52-cleanup'
import { p52Request } from '../helpers-p52-token-api'
import { cleanupP55Stories } from '../helpers-p55-story-cleanup'
import { provisionP55Stories } from '../helpers-p55-story-provision'
import type { P55StoryDemo } from '../helpers-p55-story-types'

test('Stories serve signed no-store photos and hide media as soon as its Story expires', async ({ page, request }) => {
  test.setTimeout(180_000)
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  let demo: P55StoryDemo | undefined
  try {
    demo = await provisionP55Stories(request, suffix)
    const list = await request.get(`${API}/api/v1/public/${demo.main.slug}/social/stories`, { headers: { authorization: `Bearer ${demo.actors.viewer.jwt}` } })
    await assertP52Status(list, 200, 'P57 Story list'); expect(list.headers()['cache-control']).toBe('no-store')
    const items = (await list.json() as { items: { id: string; media: string }[] }).items
    expect(items.some((item) => item.id === demo!.stories.expired)).toBe(false)
    const own = items.find((item) => item.id === demo!.stories.own)!
    expect(own.media).toMatch(new RegExp(`^/api/v1/public/${demo.main.slug}/social/stories/${own.id}/media\\?sig=[a-f0-9]{64}$`, 'i'))
    const photo = await request.get(`${API}${own.media}`)
    expect(photo.status()).toBe(200); expect(photo.headers()['cache-control']).toBe('no-store')
    await page.addInitScript(({ slug, jwt }) => sessionStorage.setItem(`rs:visitor-jwt:${slug}`, jwt), { slug: demo.main.slug, jwt: demo.actors.viewer.jwt })
    await page.goto(`/s/${demo.main.slug}`)
    await expect(page.getByRole('button', { name: `Voir les stories de @${demo.actors.viewer.username}` })).toBeVisible()
    const docResponse = await request.get(`${API}/api/v1/cms/${demo.main.slug}/story/${own.id}`, { headers: { authorization: `Bearer ${demo.agent!.token}` } })
    await assertP52Status(docResponse, 200, 'P57 Story CMS lookup')
    const document = await docResponse.json() as { data: Record<string, unknown> }
    expect(typeof document.data.media).toBe('string')
    const expiresAt = new Date(Date.now() - 1000).toISOString()
    await assertP52Status(await p52Request(request, demo.agent!.token, `/api/v1/cms/${demo.main.slug}/story/${own.id}`, 'PATCH', { data: { ...document.data, 'expires-at': expiresAt } }), 200, 'P57 expire Story')
    const authors = await request.get(`${API}/api/v1/render/${demo.main.slug}/authors/${demo.actors.viewer.username}`)
    const authorItems = (await authors.json() as { items: { id: string }[] }).items
    expect(authorItems.some((item) => item.id === own.id)).toBe(false)
    const mediaPath = `/api/v1/public/${demo.main.slug}/social/stories/${own.id}/media`
    const failedPhoto = page.waitForResponse((response) => new URL(response.url()).pathname === mediaPath && response.request().method() === 'GET')
    await page.getByRole('button', { name: `Voir les stories de @${demo.actors.viewer.username}` }).click()
    const expiredPhoto = await failedPhoto
    expect(expiredPhoto.status()).toBe(404); expect(expiredPhoto.headers()['cache-control']).toBe('no-store')
    await expect(page.getByText('Cette photo de story n’est plus disponible.')).toBeVisible()
  } finally {
    if (demo) await cleanupP55Stories(request, demo)
  }
})
