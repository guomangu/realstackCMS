import { test, expect } from '@playwright/test'
import { API, TOKEN, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let sites: string[] = []
test.afterEach(async () => {
  for (const slug of sites) await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
  sites = []
})
test('Site clone, visitor RBAC and SSE streams in Studio/public UI', async ({ page }) => {
  await registerFirstUser(); const source = `clone-src-${Date.now().toString(36)}`, target = `${source}-copy`; sites = [source, target]
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: source, name: 'Clone Source' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${source}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  await apiFetch(`/api/v1/admin/sites/${source}/theme`, { method: 'PATCH', body: JSON.stringify({ mode: 'dim', colors: { accent: '#38bdf8' } }) })
  const cloned = await apiFetch(`/api/v1/admin/sites/${source}/clone`, { method: 'POST', body: JSON.stringify({ slug: target, name: 'Clone Target' }) })
  expect(cloned.ok).toBeTruthy()
  const cloneInfo = await cloned.json() as { site: { slug: string }; clonedFrom: string; counts: Record<string, number> }
  expect(cloneInfo.site.slug).toBe(target); expect(cloneInfo.clonedFrom).toBe(source); expect(cloneInfo.counts.forms).toBeGreaterThan(0)
  const detail = JSON.stringify(await (await apiFetch(`/api/v1/admin/sites/${target}`)).json())
  expect(detail).toContain('dim'); expect(JSON.stringify(await (await apiFetch(`/api/v1/admin/sites/${target}/forms`)).json())).toContain('publier-post')
  expect(JSON.stringify(await (await apiFetch(`/api/v1/admin/sites/${target}/entity-types`)).json())).toContain('post')
  const visitorRes = await apiFetch(`/api/v1/public/${target}/auth/register`, { method: 'POST', body: JSON.stringify({ email: `${target}@test.io`, password: 'Visitor-Secret-123', displayName: 'Clone Visitor' }) })
  const visitor = await visitorRes.json() as { user?: { id: string }; id?: string }, visitorId = visitor.user?.id ?? visitor.id
  const users = await apiFetch(`/api/v1/admin/sites/${target}/end-users`), usersJson = JSON.stringify(await users.json())
  expect(usersJson).toContain(visitorId)
  const role = await apiFetch(`/api/v1/admin/sites/${target}/end-users/${visitorId}/role`, { method: 'PATCH', body: JSON.stringify({ roleSlug: 'contributor' }) })
  expect(role.ok).toBeTruthy()
  for (const streamPath of [`/api/v1/render/${target}/events?once=1`, `/api/v1/admin/sites/${target}/forms/events?once=1`]) {
    const stream = await fetch(`${API}${streamPath}`, { headers: { authorization: `Bearer ${TOKEN}` } })
    expect(stream.status).toBe(200); expect(stream.headers.get('content-type')).toContain('text/event-stream'); await stream.body?.cancel()
  }
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${target}/end-users`)
  for (const pill of ['member', 'contributor', 'moderator', 'editor']) await expect(page.getByText(pill, { exact: true }).first()).toBeVisible()
  await page.goto(`/studio/${target}/forms`); await page.getByRole('button', { name: /Publier un post/ }).click(); await expect(page.getByText('Flux temps réel').first()).toBeVisible()
  await page.goto(`/s/${target}/posts/bienvenue`); await expect(page.getByText('Flux temps réel').first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
