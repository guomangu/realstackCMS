import { UID_REGEX } from '../registry/registry.types.js'

type Preset = { uid: string; label: string; fields: [string, string][]; title: string; path: string; taxonomy?: { uid: string; terms: string[] } }
const presets: Record<string, Preset> = {
  ecommerce: { uid: 'product', label: 'Product', fields: [['name','string'],['description','text'],['price','number'],['category','taxonomy'],['image','media']], title: 'Products', path: '/products', taxonomy: { uid: 'categories', terms: ['accessories','apparel','home'] } },
  saas: { uid: 'feature', label: 'Feature', fields: [['name','string'],['description','text'],['tier','enum'],['active','boolean']], title: 'Features', path: '/features' },
  community: { uid: 'post', label: 'Post', fields: [['title','string'],['body','text'],['author','string'],['topic','taxonomy']], title: 'Community', path: '/community', taxonomy: { uid: 'topics', terms: ['announcements','questions','showcase'] } },
  blog: { uid: 'article', label: 'Article', fields: [['title','string'],['excerpt','text'],['body','richtext'],['category','taxonomy']], title: 'Articles', path: '/articles', taxonomy: { uid: 'categories', terms: ['news','guides','updates'] } },
  portfolio: { uid: 'project', label: 'Project', fields: [['title','string'],['description','text'],['image','media'],['url','url']], title: 'Projects', path: '/projects' },
  directory: { uid: 'listing', label: 'Listing', fields: [['name','string'],['description','text'],['category','taxonomy'],['location','geo_point'],['website','url']], title: 'Directory', path: '/directory', taxonomy: { uid: 'categories', terms: ['food','lodging','services'] } },
}
const title = (s: string) => s[0].toUpperCase() + s.slice(1)
/** Expands the under-100-token preset request into the validated macro contract. */
export function expandSitePreset(input: unknown) {
  const x = input && typeof input === 'object' ? input as Record<string, any> : {}, p = presets[String(x.preset)]
  if (!p) return { ok: false as const, errors: ['preset: expected ecommerce|saas|community|blog|portfolio|directory'] }
  const slug = String(x.slug ?? x.preset).toLowerCase(), name = String(x.name ?? title(String(x.preset)))
  if (!UID_REGEX.test(slug)) return { ok: false as const, errors: ['slug: invalid site slug'] }
  const locales = Array.isArray(x.locales) && x.locales.length ? x.locales : ['en']
  const count = Math.max(0, Math.min(50, Math.floor(Number(x.seedCount ?? 3) || 0)))
  const taxonomyTerms = p.taxonomy?.terms ?? []
  const fields = p.fields.map(([n, fieldType]) => ({ name: n, label: title(n), fieldType, ...(fieldType === 'taxonomy' && p.taxonomy ? { uiHints: { taxonomyUid: p.taxonomy.uid } } : {}) }))
  const seeds = Array.from({ length: count }, (_, i) => ({ entityUid: p.uid, data: Object.fromEntries(fields.filter(f => f.fieldType !== 'media' && f.fieldType !== 'geo_point').map(f => [f.name, f.fieldType === 'number' ? (i + 1) * 10 : f.fieldType === 'boolean' ? true : f.fieldType === 'taxonomy' ? taxonomyTerms[i % Math.max(1, taxonomyTerms.length)] ?? '' : `${title(f.name)} ${i + 1}`])) }))
  const macro = { site: { slug, name, locales, defaultLocale: locales[0], themeTokens: { brand: { primary: String(x.brandColor ?? '#2563eb') } } }, entityTypes: [{ uid: p.uid, displayName: p.label, singularName: p.label, pluralName: p.title, pathPattern: `${p.path}/:slug`, fields }],
    pages: [{ slug: p.uid, path: p.path, title: p.title, pageKind: 'collection', boundEntityUid: p.uid, blocks: [{ type: 'hero', title: p.title }, { type: 'view', entityUid: p.uid }] }],
    cardTemplates: [{ uid: `${p.uid}-card`, name: p.label, entityUid: p.uid, slots: { header: [{ id: 'title', kind: 'field', path: fields[0].name, widget: 'title' }] } }],
    views: [{ uid: `${p.uid}-list`, name: p.title, entityUid: p.uid, cardTemplateUid: `${p.uid}-card` }], navigation: [{ label: p.title, path: p.path }], taxonomies: p.taxonomy ? [{ uid: p.taxonomy.uid, name: title(p.taxonomy.uid), terms: p.taxonomy.terms.map(slug => ({ slug, name: title(slug) })) }] : [], seedDocuments: seeds }
  return { ok: true as const, blueprint: macro, preset: x.preset, seedCount: seeds.length }
}
