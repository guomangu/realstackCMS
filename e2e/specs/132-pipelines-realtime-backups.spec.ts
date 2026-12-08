import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'

test('task pipeline, realtime SSE and recoverable backup snapshot', async ({ page, request }) => {
  const slug = `pipeline-backup-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const admin = (path: string, init: RequestInit = {}) => apiFetch(path, { ...init, headers: { authorization: `Bearer ${accessToken}`, ...(init.headers as Record<string, string> ?? {}) } })
  try {
    expect((await admin('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Pipeline Backup E2E' }) })).status()).toBe(201)
    const task = await admin(`/api/v1/admin/sites/${slug}/task-runner/tasks`, { method: 'POST', body: JSON.stringify({ name: 'Backup pipeline', kind: 'manual', config: { action: 'ping' }, enabled: true }) })
    expect(task.ok).toBeTruthy()
    const created = await task.json()
    expect((await admin(`/api/v1/admin/sites/${slug}/task-runner/tasks/${created.id}/run`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
    expect((await admin(`/api/v1/admin/sites/${slug}/task-runner/runs`)).ok).toBeTruthy()
    const backup = await admin(`/api/v1/admin/sites/${slug}/backups`, { method: 'POST', body: JSON.stringify({ only: ['schemas', 'content'] }) })
    expect(backup.status()).toBe(201)
    const savedBackup = await backup.json()
    const restored = await admin(`/api/v1/admin/sites/${slug}/backups/${savedBackup.id}/restore`, { method: 'POST', body: '{}' })
    expect(restored.ok, await restored.text()).toBeTruthy()

    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).not.toHaveURL(/\/login(?:\?|$)/)
    await page.goto(`/studio/${slug}/task-runner`)
    await expect(page.locator('main').first()).toBeVisible()
    const realtime = await request.get(`${API}/api/v1/render/${slug}/realtime/events?once=1`)
    expect(realtime.ok()).toBeTruthy(); expect(await realtime.text()).toContain('event: connected')
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await admin(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
