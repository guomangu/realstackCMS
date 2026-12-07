import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let site = ''
test.afterEach(async () => { if (site) await apiFetch(`/api/v1/admin/sites/${site}`, { method: 'DELETE' }); site = '' })
const visitor = async (handle: string) => {
  const res = await apiFetch(`/api/v1/public/${site}/auth/register`, { method: 'POST', body: JSON.stringify({ email: `${handle}-${site}@test.io`, handle, password: 'Visitor-Secret-123', displayName: handle }) })
  return await res.json() as { jwt: string; user?: { id: string } }
}
test('Mention notifications, role-restricted forms and Canvas theme mode pills', async ({ page }) => {
  await registerFirstUser(); site = `mentions-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: site, name: 'Mentions E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${site}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  const alice = await visitor('alice'), author = await visitor('poster')
  const post = await apiFetch(`/api/v1/forms/${site}/publier-post/submissions`, { method: 'POST', headers: { authorization: `Bearer ${author.jwt}` }, body: JSON.stringify({ data: { title: 'Mention @alice', body: 'Hello @alice' } }) })
  expect(post.ok).toBeTruthy()
  const notifications = await apiFetch(`/api/v1/public/${site}/notifications?handle=alice`, { headers: { authorization: `Bearer ${alice.jwt}` } })
  expect(notifications.status()).toBe(200); expect(JSON.stringify(await notifications.json())).toContain('@alice')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${site}/compte`); await expect(page.getByText(/Notifications/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Tout marquer lu' }).click()
  expect((await apiFetch(`/api/v1/public/${site}/notifications/read`, { method: 'POST', headers: { authorization: `Bearer ${alice.jwt}` }, body: '{}' })).ok).toBeTruthy()
  const form = await apiFetch(`/api/v1/admin/sites/${site}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'editor-only', name: 'Editor only', isPublished: true, fields: [{ name: 'value', type: 'text' }], accessPolicy: { submitRole: 'roles', allowedRoles: ['editor'] } }) })
  expect(form.ok).toBeTruthy()
  const memberRes = await visitor('member'), editorRes = await visitor('editor')
  const setRole = async (u: typeof memberRes, role: string) => apiFetch(`/api/v1/admin/sites/${site}/end-users/${u.user?.id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) })
  expect((await setRole(memberRes, 'member')).ok).toBeTruthy(); expect((await setRole(editorRes, 'editor')).ok).toBeTruthy()
  const submit = (jwt: string) => apiFetch(`/api/v1/forms/${site}/editor-only/submissions`, { method: 'POST', headers: { authorization: `Bearer ${jwt}` }, body: JSON.stringify({ data: { value: 'test' } }) })
  expect((await submit(memberRes.jwt)).status()).toBe(403); expect((await submit(editorRes.jwt)).status()).toBe(201)
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${site}/canvas`)
  for (const mode of ['Sombre', 'Mi-sombre', 'Clair']) await expect(page.getByText(mode, { exact: true }).first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
