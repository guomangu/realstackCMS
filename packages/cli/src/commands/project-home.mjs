/** Ajoute un accueil au blueprint des presets qui ne définissent que leur collection. */
export function withProjectHome(blueprint) {
  const { site, pages } = blueprint
  if (pages.some(page => page?.path === '/')) return blueprint
  if (pages.length >= 50) throw new Error('Le blueprint ne peut pas accueillir une page supplémentaire.')
  const title = typeof site.name === 'string' && site.name.trim() ? site.name.trim().slice(0, 120) : site.slug
  const used = new Set(pages.map(page => page.slug))
  let slug = 'home'
  for (let i = 2; used.has(slug); i++) slug = `home-${i}`
  const collection = pages.find(page => page.pageKind === 'collection' && /^\/[a-z0-9][a-z0-9/-]*$/.test(page.path ?? ''))
  const binding = value => ({ source: 'static', value })
  const tree = [{ id: 'home-heading', type: 'ui.heading_text', props: { text: binding(title) } }]
  if (collection) tree.push({
    id: 'home-cta', type: 'ui.cta_button',
    props: { label: binding(collection.title || collection.path), href: binding(collection.path) },
  })
  const status = site.status === 'published' && pages.some(page => page.status === 'published') ? 'published' : 'draft'
  const home = { slug, path: '/', title, pageKind: 'static', status, locale: site.defaultLocale || 'fr', tree }
  const navigation = Array.isArray(site.navigation) ? site.navigation : []
  return {
    ...blueprint,
    site: { ...site, navigation: [{ label: home.locale.startsWith('fr') ? 'Accueil' : 'Home', path: '/' }, ...navigation] },
    pages: [home, ...pages],
  }
}
