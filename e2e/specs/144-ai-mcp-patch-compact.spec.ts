import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('AI MCP lists compact patch, validates it and exposes the Studio control', async ({ page }) => {
  await registerFirstUser()
  const list = await apiFetch('/api/v1/ai/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })
  expect(list.ok).toBeTruthy(); expect(JSON.stringify(await list.json())).toContain('cms_patch_compact')
  const patch = await apiFetch('/api/v1/ai/blueprint/patch-compact', { method: 'POST', body: JSON.stringify({ siteSlug: 'sitegu', dryRun: true, patch: { operations: [] } }) })
  expect(patch.status()).toBe(200); expect((await patch.json()).applied).toBe(false)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('requestfailed', req => { if (req.url().includes('/api/') && req.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(req.url()) })
  page.on('response', res => { if (res.url().includes('/api/') && res.status() >= 400) networkErrors.push(`${res.status()} ${res.url()}`) })
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email!)
  await page.getByPlaceholder('••••••••').fill(password!); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto('/studio/sitegu/ai')
  await expect(page.getByText('MCP · Incremental Compact Patch')).toBeVisible()
  const mcpCall = page.waitForResponse(res => res.url().includes('/api/v1/ai/mcp'))
  await page.getByRole('button', { name: 'Tester le patch compact' }).click()
  const result = await mcpCall
  expect(result.status()).toBe(200); expect((await result.json()).result.content[0].text).toContain('"applied":false')
  expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
})
