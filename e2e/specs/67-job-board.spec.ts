import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Job board accepts applications and admins update application status', async ({ request, page }) => {
  const slug = `jobs-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Jobs E2E' }) })).status()).toBe(201)
    const jobResponse = await apiFetch(`/api/v1/admin/sites/${slug}/jobs`, { method: 'POST', body: JSON.stringify({ title: 'E2E Engineer', description: 'Build things', status: 'published' }) })
    expect(jobResponse.ok).toBeTruthy(); const job = await jobResponse.json()
    const applicationResponse = await request.post(`${API}/api/v1/render/${slug}/jobs/${job.id}/applications`, { data: { name: 'Applicant', email: 'applicant@example.test', resumeUrl: 'https://example.test/resume' } })
    expect([200, 201]).toContain(applicationResponse.status()); const application = await applicationResponse.json()
    const updated = await apiFetch(`/api/v1/admin/sites/${slug}/jobs/applications/${application.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'shortlisted' }) })
    expect(updated.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/jobs`); await expect(page.getByText(/job|application/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
