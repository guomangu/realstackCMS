/** Les chemins Studio sont réservés dans une application publiée. */
export function isSiteBuildPrivatePath(pathname: string): boolean {
  return /^\/(studio|login|accept-invitation|reset-password)(?:\/|$)/i.test(pathname)
}

/** Convertit les liens du site configuré en chemins à la racine. */
export function siteBuildPublicPath(siteSlug: string, path: string, configuredSlug?: string): string {
  if (!configuredSlug || siteSlug !== configuredSlug || /^(https?:|#)/i.test(path)) return path
  const prefix = '/s/' + siteSlug
  if (path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?') || path.startsWith(prefix + '#')) {
    const rest = path.slice(prefix.length)
    return rest.startsWith('/') ? rest : '/' + rest
  }
  return path
}

/** Adapte un href historique pour le site publié, en conservant les URL externes. */
export function siteBuildLinkHref(path: string, configuredSlug?: string): string {
  const match = /^\/s\/([^/?#]+)(?=\/|\?|#|$)/.exec(path)
  if (match && configuredSlug && match[1] !== configuredSlug) return '/'
  return match ? siteBuildPublicPath(match[1], path, configuredSlug) : path
}
