import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Plugins route, repeater field reorder persistence and custom theme CSS variables', async ({ page }) => {
  const registration = await registerFirstUser(); temporarySite = `reorder-${Date.now().toString(36)}`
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
  const loginResponsePromise = page.waitForResponse(response => response.url().endsWith('/api/v1/auth/login') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const loginResponse = await loginResponsePromise, loginPath = new URL(page.url()).pathname
  let loginError = ''
  if (!loginResponse.ok()) {
    const body = await loginResponse.json().catch(() => ({})) as { error?: { code?: unknown; message?: unknown; details?: { retryAfterSec?: unknown } } }
    loginError = JSON.stringify({ status: loginResponse.status(), code: body.error?.code, message: body.error?.message, retryAfterSec: body.error?.details?.retryAfterSec, finalPath: loginPath })
  }
  expect(loginResponse.status(), `POST /api/v1/auth/login ${loginError || 'response body redacted'}; register=${JSON.stringify(registration)}`).toBe(200)
  await expect.poll(() => new URL(page.url()).pathname).toMatch(/^\/studio(?:\/|$)/)
  const plusRoute = `/studio/${temporarySite}/plus`, pluginsRoute = `/studio/${temporarySite}/plugins`
  await page.goto(plusRoute)
  await expect.poll(() => new URL(page.url()).pathname).toBe(plusRoute)
  await page.getByRole('main').getByRole('button', { name: /Extensions.*Ajoutez des fonctionnalités à votre site/ }).click()
  await expect.poll(() => new URL(page.url()).pathname).toBe(pluginsRoute)
  await expect(page.getByText('Extensions (plugins)', { exact: true })).toBeVisible()
  await page.goto(pluginsRoute)
  await expect.poll(() => new URL(page.url()).pathname).toBe(pluginsRoute)
  await expect(page.getByText('Extensions (plugins)', { exact: true })).toBeVisible()
  await page.goto(`/s/${temporarySite}/`); await expect(page.getByText('Home', { exact: true }).first()).toBeVisible()
  await expect.poll(() => page.locator('html').evaluate(el => { const s = getComputedStyle(el); return [s.getPropertyValue('--rs-bg').trim(), s.getPropertyValue('--rs-text').trim(), s.getPropertyValue('--rs-border').trim()] })).toEqual(['#112233', '#ddeeff', '#445566'])
  const addRow = page.getByRole('button', { name: '+ Ajouter', exact: true })
  await expect(addRow).toBeVisible(); await addRow.click(); await addRow.click()
  const alpha = page.getByLabel('Alpha'); await alpha.nth(0).fill('First row'); await alpha.nth(1).fill('Second row')
  await page.getByRole('button', { name: 'Monter la ligne' }).nth(1).click()
  await expect(alpha.nth(0)).toHaveValue('Second row'); await expect(alpha.nth(1)).toHaveValue('First row')
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click()
  await expect(page.getByText('Merci, votre réponse a été envoyée.', { exact: true })).toBeVisible()
  const submissions = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/${uid}/submissions`)
  expect(submissions.status()).toBe(200)
  const sent = await submissions.json() as { items: { data: { items: { first: string }[] } }[] }
  expect(sent.items[0].data.items.map(item => item.first)).toEqual(['Second row', 'First row'])
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
