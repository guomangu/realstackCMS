import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { seedDrupalCanvasSite } from '../helpers-canvas'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `dlq-snapshot-${Date.now().toString(36)}`
test('AI capabilities, blueprint snapshot diff and DLQ replay-all API', async () => {
  await registerFirstUser(); temporarySite = newSlug(); await seedDrupalCanvasSite(temporarySite)
  const capabilities = await apiFetch('/api/v1/ai/capabilities')
  expect(capabilities.status()).toBe(200)
  const caps = await capabilities.json() as { transformPresets?: { id: string; label: string; width: number; height?: number; format: string; fit: string }[] }
  expect(caps.transformPresets?.map(({ id }) => id)).toEqual(['thumbnail', 'hero', 'webp'])
  const exported = await apiFetch(`/api/v1/ai/export/${temporarySite}`), blueprint = await exported.json()
  expect(exported.status()).toBe(200)
  const applied = await apiFetch('/api/v1/ai/blueprint', { method: 'POST', body: JSON.stringify({ blueprint }) })
  expect(applied.status()).toBe(201)
  const result = await applied.json() as { snapshotId?: string; snapshot?: { id?: string } }
  const snapshotId = result.snapshotId ?? result.snapshot?.id
  expect(snapshotId).toBeTruthy()
  const diff = await apiFetch(`/api/v1/ai/snapshots/${snapshotId}/diff`)
  expect(diff.status()).toBe(200); expect((await diff.json() as { diff?: unknown }).diff).toBeTruthy()
  const replay = await apiFetch(`/api/v1/admin/sites/${temporarySite}/dlq/replay-all`, { method: 'POST', body: '{}' })
  expect(replay.status()).toBe(200)
  const replayData = await replay.json() as { replayedCount: number; ids: string[] }
  expect(replayData.replayedCount).toBeGreaterThanOrEqual(0); expect(Array.isArray(replayData.ids)).toBe(true)
})

test('Studio renders DLQ controls and interactive blueprint diff preview', async ({ page }) => {
  await registerFirstUser(); temporarySite = newSlug(); await seedDrupalCanvasSite(temporarySite)
  const exported = await apiFetch(`/api/v1/ai/export/${temporarySite}`)
  expect(exported.status()).toBe(200)
  const applied = await apiFetch('/api/v1/ai/blueprint', { method: 'POST', body: JSON.stringify({ blueprint: await exported.json() }) })
  expect(applied.status()).toBe(201)
  const result = await applied.json() as { snapshotId?: string; snapshot?: { id?: string } }
  expect(result.snapshotId ?? result.snapshot?.id).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/webhooks`)
  await expect(page).toHaveURL(new RegExp(`/studio/${temporarySite}/webhooks$`))
  await expect(page.getByRole('heading', { name: `Webhooks de /${temporarySite}`, exact: true })).toBeVisible()
  await expect(page.getByText('Dead Letter Queue', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Tout rejouer' })).toBeVisible()
  await page.goto(`/studio/${temporarySite}/ai`)
  await expect(page).toHaveURL(new RegExp(`/studio/${temporarySite}/ai$`))
  await expect(page.getByRole('heading', { name: `Console IA — /${temporarySite}`, exact: true })).toBeVisible()
  const preview = page.getByRole('button', { name: 'Prévisualiser le diff', exact: true }); await expect(preview).toBeVisible(); await preview.click()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
