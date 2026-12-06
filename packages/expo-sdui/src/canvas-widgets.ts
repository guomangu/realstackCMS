export function resolveCanvasHref(siteSlug: string, raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined
  const href = raw.trim()
  if (/^https?:\/\//i.test(href)) return href
  const path = href.startsWith('/') ? href : `/${href}`
  if (path === `/s/${siteSlug}` || path.startsWith(`/s/${siteSlug}/`)) return path
  return `/s/${siteSlug}${path}`
}

export function extractCardSummary(props: Record<string, unknown>): { title?: string; summary?: string; href?: string } {
  const title = props.title ?? props.heading
  const summary = props.summary ?? props.description ?? props.body
  const href = props.href ?? props.url ?? props.link
  return {
    ...(typeof title === 'string' ? { title } : {}),
    ...(typeof summary === 'string' ? { summary } : {}),
    ...(typeof href === 'string' ? { href } : {}),
  }
}
