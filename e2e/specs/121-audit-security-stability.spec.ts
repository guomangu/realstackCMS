import { test, expect } from '@playwright/test'
import { API, TOKEN, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('AppSec, SSR escaping, and Studio stability regressions', async ({ request, page }) => {
  const slug = `security-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Security E2E', defaultLocale: 'fr', locales: ['fr'] }) })).status()).toBe(201)
    const headers = await request.get(API)
    expect(headers.headers()['x-content-type-options']).toBe('nosniff')
    expect(headers.headers()['x-frame-options']).toBe('DENY')
    const denied = await request.get(`${API}/api/v1/admin/sites/${slug}/pages`, { headers: { authorization: `Bearer ${TOKEN}`, 'X-Site-Slug': 'another-site' } })
    expect(denied.status()).toBe(403)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'xss', path: '/xss', title: '</script><script>alert(1)</script>', status: 'published' }) })).ok).toBeTruthy()
    const rendered = await request.get(`${API}/s/${slug}/xss`)
    expect(rendered.status()).toBe(200)
    const html = await rendered.text()
    expect(html).toMatch(/<html[^>]+lang="fr"/i)
    expect(html).not.toContain('</script><script>alert(1)</script>')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    for (const route of ['/studio', '/login']) {
      await page.goto(route)
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
      await expect(page.locator('main, [role="main"]').first()).toBeVisible()
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
