import { randomUUID } from 'node:crypto'
import { expect, type Page } from '@playwright/test'
import { apiFetch, FIRST_E2E_USER, registerFirstUser } from './helpers'

/** Registers the synthetic first admin when needed, then exercises the UI login. */
export async function loginFirstE2EUser(page: Page): Promise<void> {
  const registration = await registerFirstUser()
  expect([201, 403]).toContain(registration.status)
  if (registration.status === 403) expect(registration.code).toBe('INVITATION_REQUIRED')
  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(FIRST_E2E_USER.email)
  await page.getByPlaceholder('••••••••').fill(FIRST_E2E_USER.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio(?:\/|$)/)
}

/** Crée un site isolé puis le supprime, même si le scénario Studio échoue. */
export async function withSiteGuFixture(run: (slug: string) => Promise<void>): Promise<void> {
  const slug = `sitegu-e2e-${randomUUID().replaceAll('-', '')}`
  try {
    const response = await apiFetch('/api/v1/admin/sites', {
      method: 'POST',
      body: JSON.stringify({ slug, name: 'SiteGu E2E', defaultLocale: 'fr', locales: ['fr'] }),
    })
    if (response.status() !== 201) throw new Error(`Temporary site creation failed: ${response.status()}`)
    await run(slug)
  } finally {
    const deleted = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
    if (!deleted.ok && deleted.status() !== 404) throw new Error(`Temporary site cleanup failed: ${deleted.status()}`)
  }
}
