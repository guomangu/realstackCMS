import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'

test('flow dry-run, API-key quota usage and webhook DLQ replay', async ({ page }) => {
  const slug = `flow-quota-dlq-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const admin = (path: string, init: RequestInit = {}) => apiFetch(path, { ...init, headers: { authorization: `Bearer ${accessToken}`, ...(init.headers as Record<string, string> ?? {}) } })
  try {
    expect((await admin('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Flow Quota DLQ E2E' }) })).status()).toBe(201)
    const flowResponse = await admin(`/api/v1/admin/sites/${slug}/flows`, { method: 'POST', body: JSON.stringify({ name: 'Dry-run pipeline', trigger: 'manual', nodes: [{ id: 'start', type: 'trigger' }, { id: 'step', type: 'transform' }] }) })
    expect(flowResponse.ok).toBeTruthy()
    const flow = await flowResponse.json()
    const dryRun = await admin(`/api/v1/admin/sites/${slug}/flows/${flow.id}/dry-run`, { method: 'POST', body: JSON.stringify({ context: {} }) })
    expect(dryRun.ok).toBeTruthy()
    expect((await dryRun.json()).dryRun).toBe(true)
    const runs = await admin(`/api/v1/admin/sites/${slug}/flows/${flow.id}/runs`)
    expect(((await runs.json()) as { items: unknown[] }).items).toHaveLength(0)
    const keyResponse = await admin(`/api/v1/admin/sites/${slug}/api-keys`, { method: 'POST', body: JSON.stringify({ name: 'Quota check', scopes: ['content:read'] }) })
    expect(keyResponse.ok).toBeTruthy()
    const key = await keyResponse.json()
    expect((await admin(`/api/v1/admin/sites/${slug}/api-keys/${key.key.id}/quota`, { method: 'PATCH', body: JSON.stringify({ quota: 120 }) })).ok).toBeTruthy()
    const usage = await admin(`/api/v1/admin/sites/${slug}/api-keys/${key.key.id}/usage`)
    expect(usage.ok).toBeTruthy(); expect(JSON.stringify(await usage.json())).toMatch(/usage|quota|used/i)
    const replay = await admin(`/api/v1/admin/sites/${slug}/dlq/replay-all`, { method: 'POST', body: '{}' })
    expect(replay.status()).toBe(200); expect(Array.isArray((await replay.json()).ids)).toBe(true)

    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
    page.on('requestfailed', request => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(request.url()) })
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).not.toHaveURL(/\/login(?:\?|$)/)
    await page.goto(`/studio/${slug}/flows`); await expect(page).toHaveURL(new RegExp(`/studio/${slug}/flows`)); await expect(page.getByRole('heading', { name: 'Visual flows' })).toBeVisible()
    await page.goto(`/studio/${slug}/webhook-portal`); await expect(page.locator('main').first()).toBeVisible()
    await page.goto(`/studio/${slug}/api-keys`); await expect(page.locator('main').first()).toBeVisible()
    await page.goto(`/studio/${slug}/webhooks`); await expect(page.getByRole('button', { name: 'Tout rejouer' })).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally { await admin(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
