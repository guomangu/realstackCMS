import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Client portal projects expose milestones for client approval', async ({ request, page }) => {
  const slug = `portal-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Portal E2E' }) })).status()).toBe(201)
    const projectResponse = await apiFetch(`/api/v1/admin/sites/${slug}/portal/projects`, { method: 'POST', body: JSON.stringify({ name: 'E2E Project', clientEmail: 'client@example.test' }) })
    expect(projectResponse.ok).toBeTruthy(); const project = await projectResponse.json()
    const milestoneResponse = await apiFetch(`/api/v1/admin/sites/${slug}/portal/projects/${project.id}/milestones`, { method: 'POST', body: JSON.stringify({ title: 'Design approval', status: 'pending' }) })
    expect(milestoneResponse.ok).toBeTruthy(); const milestone = await milestoneResponse.json()
    const approved = await request.post(`${API}/api/v1/render/${slug}/portal/${project.token}/milestones/${milestone.id}/approve`, { data: {} })
    expect(approved.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/portal`); await expect(page.getByText(/project|milestone|portal/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
