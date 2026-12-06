import type { ResolvedCanvasNode } from '../canvas/canvas.types.js'
import { renderCodeTemplate, sanitizeScopedCss } from '../canvas/code-template.js'
const esc = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const tags: Record<string, string> = { 'ui.horizontal_carousel': 'div', HorizontalCarousel: 'div', 'ui.grid_container': 'div', Grid: 'div', 'ui.stack_container': 'div', Stack: 'div', 'ui.heading_text': 'h2', 'ui.cta_button': 'a', 'ui.rich_text': 'div', 'ui.hero_banner': 'section', HeroBanner: 'section', 'ui.media_banner': 'section', 'ui.badge_chip': 'span', 'ui.content_card': 'article', ContentCard: 'article' }
export function renderCanvasNodes(nodes: ResolvedCanvasNode[] = [], siteSlug?: string): string {
  return nodes.map((n) => {
    const component = n.component ?? n.type ?? 'div', props = n.resolvedProps ?? n.props ?? {}, child = renderCanvasNodes(n.children ?? [], siteSlug), text = props.text ?? props.title ?? props.label ?? ''
    if (props.codeTemplate && props.isPublished === true) return `<div data-canvas-code>${props.cssTemplate ? `<style>${sanitizeScopedCss(String(props.cssTemplate))}</style>` : ''}${renderCodeTemplate(String(props.codeTemplate), props)}</div>`
    if (component === 'core.visual_query' || component === 'VisualQueryList') return `<div class="visual-query">${renderCanvasNodes(n.slots.items ?? [], siteSlug)}</div>`
    const tag = tags[component] ?? 'div', image = props.image ?? props.mediaUrl, safeImage = typeof image === 'string' && image.trim() && /^(https?:\/\/|\/)/i.test(image) ? `<img src="${esc(image)}" alt="${esc(props.alt ?? props.title ?? '')}" loading="lazy"/>` : ''
    const body = safeImage + (child || esc(text))
    if ((component === 'ContentCard' || component === 'ui.content_card') && typeof props.href === 'string' && props.href.startsWith('/')) return `<${tag} data-component="${esc(component)}"><a href="${esc(siteSlug ? `/s/${siteSlug}${props.href}` : props.href)}">${body}</a></${tag}>`
    const href = typeof props.href === 'string' && /^(https?:|\/|#)/.test(props.href) ? ` href="${esc(props.href)}"` : ''
    return `<${tag}${href} data-component="${esc(component)}">${body}</${tag}>`
  }).join('')
}
export function renderGlobalRegions(regions?: { header: ResolvedCanvasNode[][]; footer: ResolvedCanvasNode[][]; announcement: ResolvedCanvasNode[][]; sidebar: ResolvedCanvasNode[][] }, siteSlug?: string): string {
  if (!regions) return ''
  return (['announcement', 'header', 'sidebar', 'footer'] as const).map((region) => `<div data-region="${region}">${regions[region].map((nodes) => renderCanvasNodes(nodes, siteSlug)).join('')}</div>`).join('')
}
