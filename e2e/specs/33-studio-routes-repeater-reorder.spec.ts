import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Plugins route, repeater field reorder persistence and custom theme CSS variables', async ({ page }) => {
  await registerFirstUser(); temporarySite = `reorder-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Repeater Reorder E2E' }) })).status()).toBe(201)
  const plugins = await apiFetch('/api/v1/plugins'); expect(plugins.status()).toBe(200)
  const theme = await apiFetch(`/api/v1/admin/sites/${temporarySite}/theme`, { method: 'PATCH', body: JSON.stringify({ colors: { background: '#112233', text: '#ddeeff', border: '#445566' } }) })
  expect(theme.status()).toBe(200)
  expect((await theme.json() as { colors: Record<string, string> }).colors).toMatchObject({ background: '#112233', text: '#ddeeff', border: '#445566' })
  const uid = 'ordered-form'
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: 'Ordered form', isPublished: true, steps: [{ id: 'one', title: 'One' }], fields: [{ name: 'items', label: 'Items', type: 'repeater', maxItems: 3, stepId: 'one', subFields: [{ name: 'first', type: 'text', label: 'Alpha' }, { name: 'second', type: 'text', label: 'Beta' }] }] }) })
  const formError = form.ok ? '' : (await form.text()).slice(0, 240)
  expect(form.ok, `Forms POST returned ${form.status()}: ${formError}`).toBeTruthy()
  await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'Home', status: 'published', tree: [{ type: 'ui.form_embed', props: { formUid: uid } }] }) })
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/plugins`)
  await expect(page.locator('main')).toBeVisible(); await expect(page.getByText(/404/)).toHaveCount(0)
  await page.goto(`/s/${temporarySite}/`); await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
  await expect.poll(() => page.locator('html').evaluate(el => { const s = getComputedStyle(el); return [s.getPropertyValue('--rs-bg').trim(), s.getPropertyValue('--rs-text').trim(), s.getPropertyValue('--rs-border').trim()] })).toEqual(['#112233', '#ddeeff', '#445566'])
  const up = page.getByRole('button', { name: 'Monter la ligne' }).first(), down = page.getByRole('button', { name: 'Descendre la ligne' }).first()
  await expect(up).toBeVisible(); await expect(down).toBeVisible(); await down.click(); await up.click()
  const reordered = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/${uid}/reorder`, { method: 'PATCH', body: JSON.stringify({ fields: ['second', 'first'], steps: ['one'] }) })
  expect(reordered.ok).toBeTruthy(); expect(JSON.stringify(await reordered.json())).toMatch(/second.*first/)
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
