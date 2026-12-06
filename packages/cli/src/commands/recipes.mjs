export function recipeListCommand({ client }) {
  return client.get('/api/v1/admin/recipes')
}

export function recipeApplyCommand({ client, config, site, recipeId }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.post(`/api/v1/admin/sites/${encodeURIComponent(slug)}/recipes/${encodeURIComponent(recipeId)}/apply`, {})
}

export async function recipeCheckCommand({ client, config, site }) {
  const siteSlug = site ?? config?.siteSlug ?? 'mon-site'
  const [blueprint, recipes] = await Promise.all([
    client.get(`/api/v1/ai/export/${encodeURIComponent(siteSlug)}`),
    client.get('/api/v1/admin/recipes'),
  ])
  const availableRecipes = Array.isArray(recipes) ? recipes : recipes?.recipes ?? []
  return {
    siteSlug,
    hasEntities: (blueprint?.entityTypes ?? []).length > 0,
    hasTaxonomies: (blueprint?.taxonomies ?? []).length > 0,
    hasGlobalRegions: (blueprint?.globalRegions ?? []).length > 0,
    pageCount: (blueprint?.pages ?? []).length,
    availableRecipes,
  }
}
