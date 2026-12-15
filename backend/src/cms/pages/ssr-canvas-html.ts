import { canvasPublicHref, sitePublicPath } from './site-public-path.js'
import type { ResolvedCanvasNode } from '../canvas/canvas.types.js'
import { renderCodeTemplate, sanitizeScopedCss } from '../canvas/code-template.js'
const esc = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const tags: Record<string, string> = { 'ui.horizontal_carousel': 'div', HorizontalCarousel: 'div', 'ui.grid_container': 'div', Grid: 'div', 'ui.stack_container': 'div', Stack: 'div', 'ui.heading_text': 'h2', 'ui.cta_button': 'a', 'ui.rich_text': 'div', 'ui.hero_banner': 'section', HeroBanner: 'section', 'ui.media_banner': 'section', 'ui.badge_chip': 'span', 'ui.content_card': 'article', ContentCard: 'article' }
export function renderCanvasNodes(nodes: ResolvedCanvasNode[] = [], siteSlug?: string, domainRoot = false): string {
  return nodes.map((n) => {
    const component = n.component ?? n.type ?? 'div', props = n.resolvedProps ?? n.props ?? {}, child = renderCanvasNodes(n.children ?? [], siteSlug, domainRoot), text = props.text ?? props.title ?? props.label ?? ''
    if (props.codeTemplate && props.isPublished === true) return `<div data-canvas-code>${props.scopedCss || props.cssTemplate ? `<style>${sanitizeScopedCss(String(props.scopedCss ?? props.cssTemplate))}</style>` : ''}${renderCodeTemplate(String(props.codeTemplate), props)}</div>`
    if (component === 'core.visual_query' || component === 'VisualQueryList') return `<div class="visual-query">${renderCanvasNodes(n.slots.items ?? [], siteSlug, domainRoot)}</div>`
    if (component === 'ui.form_embed') return `<section data-form-uid="${esc(props.formUid)}"><h2>${esc(props.title ?? 'Formulaire')}</h2><p>Formulaire : ${esc(props.formUid)}</p></section>`
    if (component === 'ui.reaction_bar') return `<div class="rs-reactions" data-entity="${esc(props.entityUid)}" data-document="${esc(props.docId)}"><span class="rs-reaction-count">${esc(props.likes ?? 0)} réactions</span></div>`
    if (component === 'ui.wiki_toc') return `<section class="rs-wiki-toc"><h2>${esc(props.title ?? 'Sommaire')}</h2></section>`
    if (component === 'ui.comment_list') return `<section data-comment-list="${esc(props.postSlug)}" data-entity="${esc(props.entityUid)}"><h2>${esc(props.title ?? 'Commentaires')}</h2></section>`
    if (component === 'ui.wiki_history') return `<section data-wiki-history="${esc(props.slug)}" data-entity="${esc(props.entityUid)}"><h2>${esc(props.title ?? 'Historique')}</h2></section>`
    if (component === 'ui.notification_bell') return `<section data-widget="ui.notification_bell"><h2>${esc(props.title ?? 'Notifications')}</h2><span>${esc(props.handle ?? '')}</span></section>`
    if (component === 'ui.theme_switcher') return `<div data-widget="ui.theme_switcher">${esc(props.title ?? '')}</div>`
    if (component === 'ui.author_profile') return `<section data-widget="ui.author_profile" data-handle="${esc(props.handle ?? '')}"><h2>${esc(props.title ?? props.handle ?? 'Author')}</h2></section>`
    if (component === 'ui.community_stats') return `<section data-widget="ui.community_stats"><h2>${esc(props.title ?? 'Statistiques communauté')}</h2></section>`
    if (component === 'ui.trending_feed') return `<section data-widget="ui.trending_feed" data-entity="${esc(props.entityUid ?? '')}"><h2>${esc(props.title ?? 'Tendances')}</h2></section>`
    if (component === 'ui.contributors_grid') return `<section data-widget="ui.contributors_grid"><h2>${esc(props.title ?? 'Contributeurs')}</h2></section>`
    if (component === 'ui.tag_cloud') return `<section data-widget="ui.tag_cloud"><h2>${esc(props.title ?? 'Sujets populaires')}</h2></section>`
    if (component === 'ui.doc_neighbors') return `<section data-widget="ui.doc_neighbors" data-entity="${esc(props.entityUid ?? '')}" data-slug="${esc(props.slug ?? '')}"><h2>${esc(props.title ?? 'Navigation')}</h2></section>`
    if (component === 'ui.activity_feed') return `<section data-widget="ui.activity_feed"><h2>${esc(props.title ?? 'Activité récente')}</h2></section>`
    if (component === 'ui.breadcrumbs_bar') return `<nav data-widget="ui.breadcrumbs_bar" aria-label="${esc(props.title ?? "Fil d'Ariane")}">${esc(props.path ?? '')}</nav>`
    if (component === 'ui.bookmark_button') return `<button type="button" data-widget="ui.bookmark_button" data-entity="${esc(props.entityUid ?? '')}" data-document="${esc(props.docId ?? '')}">${esc(props.label ?? 'Favori')}</button>`
    if (component === 'ui.markdown_export') return `<a data-widget="ui.markdown_export" href="/api/v1/render/${esc(siteSlug ?? '')}/markdown/${esc(props.entityUid ?? '')}/${esc(props.slug ?? '')}">${esc(props.label ?? 'Exporter en Markdown')}</a>`
    if (component === 'ui.share_bar') return `<nav data-widget="ui.share_bar" data-path="${esc(props.path ?? '/')}" aria-label="${esc(props.title ?? 'Partager')}"><a href="/api/v1/render/${esc(siteSlug ?? '')}/feed.xml">RSS</a><a href="/api/v1/render/${esc(siteSlug ?? '')}/feed.json">JSON Feed</a></nav>`
    if (component === 'ui.site_nav') return `<nav data-widget="ui.site_nav" data-orientation="${esc(props.orientation ?? 'horizontal')}" aria-label="${esc(props.title ?? 'Navigation')}"><a href="${esc(sitePublicPath(siteSlug, '/', domainRoot))}">${esc(props.title ?? 'Accueil')}</a></nav>`
    if (component === 'ui.reading_stats') return `<aside data-widget="ui.reading_stats" data-entity="${esc(props.entityUid ?? '')}" data-slug="${esc(props.slug ?? '')}">${esc(props.title ?? 'Temps de lecture')}</aside>`
    if (component === 'ui.callout_box') return `<aside data-widget="ui.callout_box" data-variant="${esc(props.variant ?? 'info')}"><strong>${esc(props.title ?? '')}</strong><p>${esc(props.text ?? '')}</p></aside>`
    if (component === 'ui.forms_directory') return `<section data-widget="ui.forms_directory"><h2>${esc(props.title ?? 'Formulaires')}</h2></section>`
    if (component === 'ui.form_stats') return `<aside data-widget="ui.form_stats" data-uid="${esc(props.uid ?? '')}">${esc(props.title ?? 'Statistiques formulaire')}</aside>`
    if (component === 'ui.wiki_backlinks') return `<section data-widget="ui.wiki_backlinks" data-slug="${esc(props.slug ?? '')}"><h2>${esc(props.title ?? 'Liens entrants')}</h2></section>`
    const tag = tags[component] ?? 'div', image = props.image ?? props.mediaUrl, safeImage = typeof image === 'string' && image.trim() && /^(https?:\/\/|\/)/i.test(image) ? `<img src="${esc(image)}" alt="${esc(props.alt ?? props.title ?? '')}" loading="lazy"/>` : ''
    const spacing = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? `${Math.max(0, Math.min(64, v))}px` : undefined
    const align = props.align ?? props.alignItems
    const container = ['Grid','ui.grid_container','Stack','ui.stack_container','Slot','HorizontalCarousel','ui.horizontal_carousel'].includes(component)
    const style = container ? [spacing(props.padding) && `padding:${spacing(props.padding)}`, spacing(props.gap) && `gap:${spacing(props.gap)}`, ['flex-start','center','flex-end','stretch'].includes(String(align)) && `align-items:${align}`].filter(Boolean).join(';') : ''
    const scoped = props.scopedCss ? `<style>${sanitizeScopedCss(String(props.scopedCss))}</style>` : ''
    const body = scoped + safeImage + (child || esc(text))
    if ((component === 'ContentCard' || component === 'ui.content_card') && typeof props.href === 'string' && props.href.startsWith('/')) return `<${tag} data-component="${esc(component)}"><a href="${esc(sitePublicPath(siteSlug, props.href, domainRoot))}">${body}</a></${tag}>`
    const target = canvasPublicHref(props.href, siteSlug, domainRoot), href = target ? ` href="${esc(target)}"` : ''
    return `<${tag}${href}${style ? ` style="${esc(style)}"` : ''} data-component="${esc(component)}">${body}</${tag}>`
  }).join('')
}
export function renderGlobalRegions(regions?: { header: ResolvedCanvasNode[][]; footer: ResolvedCanvasNode[][]; announcement: ResolvedCanvasNode[][]; sidebar: ResolvedCanvasNode[][] }, siteSlug?: string, filter?: ('header'|'announcement'|'sidebar'|'footer')[], domainRoot = false): string {
  if (!regions) return ''
  return (filter ?? ['announcement', 'header', 'sidebar', 'footer']).map((region) => `<div data-region="${region}">${regions[region].map((nodes) => renderCanvasNodes(nodes, siteSlug, domainRoot)).join('')}</div>`).join('')
}
