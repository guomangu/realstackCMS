export function recipeListCommand({ client }) {
  return client.get('/api/v1/admin/recipes')
}

export function recipeApplyCommand({ client, config, site, recipeId }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.post(`/api/v1/admin/sites/${encodeURIComponent(slug)}/recipes/${encodeURIComponent(recipeId)}/apply`, {})
}
