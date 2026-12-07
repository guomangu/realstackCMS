import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `social-wiki-${Date.now().toString(36)}`
test('Social and Wiki recipes seed functional content and render in Studio/public site', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Social Wiki E2E' }) })).status()).toBe(201)
  const social = await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })
  expect(social.status()).toBe(200)
  const entities = await (await apiFetch(`/api/v1/admin/sites/${temporarySite}/entity-types`)).json()
  expect(JSON.stringify(entities)).toContain('post')
  const forms = await (await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`)).json()
  expect(JSON.stringify(forms)).toContain('publier-post')
  const posts = await apiFetch(`/api/v1/cms/${temporarySite}/post`), postsData = await posts.json() as { data?: { id: string; likes?: number }[]; items?: { id: string; likes?: number }[] }
  const seededPosts = postsData.data ?? postsData.items ?? []
  expect(seededPosts.length).toBeGreaterThan(0)
  const first = seededPosts[0], reaction = await apiFetch(`/api/v1/cms/${temporarySite}/post/${first.id}/react`, { method: 'POST', body: JSON.stringify({ type: 'like', delta: 1 }) })
  expect(reaction.status()).toBe(200)
  const reacted = await reaction.json() as { likes?: number; data?: { likes?: number } }
  expect(reacted.data?.likes ?? reacted.likes).toBe((first.likes ?? 0) + 1)
  const wiki = await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })
  expect(wiki.status()).toBe(200)
  expect(JSON.stringify(await (await apiFetch(`/api/v1/admin/sites/${temporarySite}/entity-types`)).json())).toContain('wiki-page')
  expect(JSON.stringify(await (await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`)).json())).toContain('proposer-edition')
  const toc = await (await request.get(`${API}/api/v1/render/${temporarySite}/wiki-toc`)).json() as { sections?: unknown[]; items?: unknown[] }
  expect((toc.sections?.length ?? 0) + (toc.items?.length ?? 0)).toBeGreaterThan(0)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/canvas`)
  await expect(page.getByText('Réseau Social')).toBeVisible(); await expect(page.getByText('Wiki Collaboratif')).toBeVisible()
  await page.goto(`/s/${temporarySite}/`); expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
