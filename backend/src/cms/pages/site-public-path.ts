/** Construit les liens internes du rendu public pour le domaine ou le préfixe historique. */
export function sitePublicPath(siteSlug: string | undefined, path: string, domainRoot = false): string {
  const clean = path.startsWith('/') && !path.startsWith('//') && !/[\\\x00-\x1f\x7f]/.test(path) ? path : '/'
  if (domainRoot) return clean
  if (!siteSlug) return clean
  return `/s/${siteSlug}${clean === '/' ? '' : clean}`
}

/** Accepte les ancres et URL HTTP(S), et résout les chemins internes du site. */
export function canvasPublicHref(value: unknown, siteSlug?: string, domainRoot = false): string | null {
  if (typeof value !== 'string' || /[\\\x00-\x1f\x7f]/.test(value)) return null
  if (value.startsWith('/')) return value.startsWith('/api/') ? value : sitePublicPath(siteSlug, value, domainRoot)
  return /^(https?:\/\/|#)/i.test(value) ? value : null
}
