import { apiFetch } from './helpers'

/** Creates an isolated Drupal-ready site and its published Canvas code component. */
export async function seedDrupalCanvasSite(slug: string): Promise<void> {
  const created = await apiFetch('/api/v1/admin/sites', {
    method: 'POST', body: JSON.stringify({ slug, name: 'Drupal Canvas E2E' }),
  })
  if (!created.ok) throw new Error(`Site seed failed: ${created.status()}`)
  const recipes = await apiFetch('/api/v1/admin/recipes')
  const list = await recipes.json() as { items?: { id: string; name: string; description: string }[] }
  if (!recipes.ok || !list.items?.some(recipe => recipe.id === 'blog-carousel')) {
    throw new Error('blog-carousel recipe is unavailable')
  }
  const applied = await apiFetch(`/api/v1/admin/sites/${slug}/recipes/blog-carousel/apply`, { method: 'POST', body: '{}' })
  if (!applied.ok) throw new Error(`Recipe apply failed: ${applied.status()}`)
  const component = await apiFetch(`/api/v1/admin/sites/${slug}/canvas-components`, {
    method: 'POST', body: JSON.stringify({ uid: 'custom/e2e-banner', name: 'E2E Banner', category: 'Code Lab', kind: 'code', isPublished: true, propsSchema: { title: 'string' }, slotsSchema: {}, codeTemplate: '<div>{{title}}</div>' }),
  })
  if (!component.ok) throw new Error(`Component registration failed: ${component.status()}`)
}

/** Removes a seeded site, tolerating the not-found result when creation failed. */
export async function deleteDrupalCanvasSite(slug: string): Promise<void> {
  const deleted = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
  if (!deleted.ok && deleted.status() !== 404) {
    throw new Error(`Site cleanup failed for ${slug}: ${deleted.status()}`)
  }
}
