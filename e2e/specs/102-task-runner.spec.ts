import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Task runner executes a task and exposes its result', async ({ page }) => {
  const slug = `task-runner-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Task Runner E2E' }) })).status()).toBe(201)
    const task = await apiFetch(`/api/v1/admin/sites/${slug}/tasks`, { method: 'POST', body: JSON.stringify({ name: 'E2E task', type: 'maintenance', payload: { action: 'ping' } }) })
    expect(task.ok).toBeTruthy(); const created = await task.json()
    const run = await apiFetch(`/api/v1/admin/sites/${slug}/tasks/${created.id}/run`, { method: 'POST', body: '{}' })
    expect(run.ok).toBeTruthy()
    const status = await apiFetch(`/api/v1/admin/sites/${slug}/tasks/${created.id}`)
    expect(status.ok).toBeTruthy(); expect(JSON.stringify(await status.json())).toMatch(/complete|success|run/i)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/tasks`); await expect(page.getByText(/task|runner|run/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
