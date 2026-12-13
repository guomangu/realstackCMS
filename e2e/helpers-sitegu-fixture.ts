import { randomUUID } from 'node:crypto'
import { apiFetch } from './helpers'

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
