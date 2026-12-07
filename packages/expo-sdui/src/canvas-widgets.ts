export function resolveCanvasHref(siteSlug: string, raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined
  const href = raw.trim()
  if (/^https?:\/\//i.test(href)) return href
  const path = href.startsWith('/') ? href : `/${href}`
  if (path === '/') return `/s/${siteSlug}`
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

export function extractExposedFilterValues(rows: Record<string, unknown>[], field = 'category'): string[] {
  return [...new Set(rows.map((row) => row[field]).filter((value): value is string => typeof value === 'string' && value.trim().length > 0))]
}

export function filterLoopItems<T extends Record<string, unknown>>(rows: T[], field: string, selected?: string): T[] {
  return selected === 'Tous' || !selected ? rows : rows.filter((row) => String(row[field] ?? '') === selected)
}

export function resolveContainerStyle(props: Record<string, unknown>): Record<string, unknown> {
  const clamp = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? Math.min(64, Math.max(0, value)) : undefined
  const gap = clamp(props.gap)
  const padding = clamp(props.padding)
  const align = props.align ?? props.alignItems
  const alignItems = ['flex-start', 'center', 'flex-end', 'stretch'].includes(String(align)) ? align : undefined
  return { ...(gap === undefined ? {} : { gap }), ...(padding === undefined ? {} : { padding }), ...(alignItems === undefined ? {} : { alignItems }) }
}

export function normalizeBreadcrumbs(siteSlug: string, items: { label: string; path: string }[]): { label: string; path: string; href: string | undefined }[] {
  return items.map(({ label, path }) => ({ label, path, href: resolveCanvasHref(siteSlug, path) }))
}

export function cloneCanvasSubtree<T extends Record<string, unknown>>(node: T, suffix: string): T {
  const clone: Record<string, unknown> = { ...node }
  const identifier = typeof node.id === 'string' ? node.id : typeof node.uid === 'string' ? node.uid : 'node'
  if ('id' in node || !('uid' in node)) clone.id = `${identifier}-${suffix}`
  if ('uid' in node) clone.uid = `${identifier}-${suffix}`
  if (Array.isArray(node.children)) clone.children = node.children.map((child, index) =>
    child && typeof child === 'object' ? cloneCanvasSubtree(child as Record<string, unknown>, `${suffix}-${index + 1}`) : child)
  if (node.slots && typeof node.slots === 'object') clone.slots = Object.fromEntries(Object.entries(node.slots as Record<string, unknown>).map(([slot, children]) =>
    [slot, Array.isArray(children) ? children.map((child, index) => child && typeof child === 'object' ? cloneCanvasSubtree(child as Record<string, unknown>, `${suffix}-${slot}-${index + 1}`) : child) : children]))
  return clone as T
}

export function matchesRegionVisibility(path: string, visibilityRules: { includePaths?: string[]; excludePaths?: string[] } = {}): boolean {
  const matches = (rule: string) => {
    if (rule === '*') return true
    if (rule.endsWith('*')) return path.startsWith(rule.slice(0, -1))
    if (rule === '/') return path === '/'
    return path === rule || path.startsWith(`${rule.replace(/\/$/, '')}/`)
  }
  const includes = visibilityRules.includePaths ?? []
  const excludes = visibilityRules.excludePaths ?? []
  return !excludes.some(matches) && (!includes.length || includes.some(matches))
}

export function buildMediaTransformUrl(baseUrl: string, opts: { preset?: string; width?: number; height?: number; format?: string } = {}): string {
  const hashIndex = baseUrl.indexOf('#')
  const withoutHash = hashIndex < 0 ? baseUrl : baseUrl.slice(0, hashIndex)
  const hash = hashIndex < 0 ? '' : baseUrl.slice(hashIndex)
  const queryIndex = withoutHash.indexOf('?')
  const path = queryIndex < 0 ? withoutHash : withoutHash.slice(0, queryIndex)
  const params = new URLSearchParams(queryIndex < 0 ? '' : withoutHash.slice(queryIndex + 1))
  if (opts.preset?.trim()) params.set('preset', opts.preset)
  if (opts.width !== undefined) params.set('w', String(opts.width))
  if (opts.height !== undefined) params.set('h', String(opts.height))
  if (opts.format?.trim()) params.set('format', opts.format)
  const query = params.toString()
  return `${path}${query ? `?${query}` : ''}${hash}`
}

const CANVAS_COMPONENTS: Record<string, string> = {
  'ui.form_embed': 'FormEmbed', 'ui.reaction_bar': 'ReactionBar', 'ui.wiki_toc': 'WikiToc', 'ui.comment_list': 'CommentList', 'ui.wiki_history': 'WikiHistory',
  'ui.horizontal_carousel': 'HorizontalCarousel', 'core.visual_query': 'VisualQueryList', 'ui.content_card': 'ContentCard',
  'ui.hero_banner': 'HeroBanner', 'ui.grid_container': 'Grid', 'ui.stack_container': 'Stack', 'ui.heading_text': 'HeadingText',
  'ui.cta_button': 'CtaButton', 'ui.rich_text': 'RichText', 'ui.media_banner': 'MediaBanner', 'ui.badge_chip': 'BadgeChip',
}
export function normalizeCanvasComponentType(type: string): string {
  return CANVAS_COMPONENTS[type] ?? type
}
