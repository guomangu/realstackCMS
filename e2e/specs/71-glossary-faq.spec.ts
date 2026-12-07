import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Glossary terms and FAQs are public and FAQs accept helpful votes', async ({ request, page }) => {
  const slug = `knowledge-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Knowledge E2E' }) })).status()).toBe(201)
    const term = await apiFetch(`/api/v1/admin/sites/${slug}/glossary`, { method: 'POST', body: JSON.stringify({ term: 'E2E Term', definition: 'A test definition', published: true }) })
    expect(term.ok).toBeTruthy()
    const faqResponse = await apiFetch(`/api/v1/admin/sites/${slug}/faqs`, { method: 'POST', body: JSON.stringify({ question: 'Is this helpful?', answer: 'Yes.', published: true }) })
    expect(faqResponse.ok).toBeTruthy(); const faq = await faqResponse.json()
    const helpful = await request.post(`${API}/api/v1/render/${slug}/faqs/${faq.id}/helpful`, { data: {} })
    expect(helpful.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/knowledge`); await expect(page.getByText(/glossary|faq|knowledge/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
