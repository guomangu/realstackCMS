import type { ComponentContract } from './canvas.types.js'
const make = (uid: string, props: Record<string, string> = {}, slots: ComponentContract['slotsSchema'] = {}): ComponentContract => ({ uid, name: uid.split('.').pop()!, description: `Render ${uid}`, usageHints: [], examples: [], propsSchema: props, slotsSchema: slots })
const cardSlots = { actions: { allowedComponents: ['*'] } }, itemSlots = { items: { allowedComponents: ['*'] } }, queryProps = { view: 'string', viewUid: 'string', entityUid: 'string', entity: 'string', filterLogic: 'string', contextualFilters: 'any', sort: 'string', viewMode: 'string', limit: 'number' }
export const BUILTIN_COMPONENTS: ComponentContract[] = [
  make('ui.horizontal_carousel', { columns: 'number', gap: 'number' }, { items: { allowedComponents: ['core.visual_query', 'VisualQueryList'] } }),
  make('core.visual_query', queryProps, { itemTemplate: { allowedComponents: ['*'] } }),
  make('ui.content_card', { title: 'string', image: 'string', href: 'string', slug: 'string', summary: 'string' }, cardSlots),
  make('ui.hero_banner', { title: 'string', subtitle: 'string', image: 'string', color: 'string' }, { actions: { allowedComponents: ['*'] }, ...itemSlots }),
  make('ui.grid_container', { columns: 'number', gap: 'number' }, itemSlots),
  make('ui.stack_container', { gap: 'number' }, itemSlots),
  make('ui.heading_text', { text: 'string', title: 'string', level: 'number' }),
  make('ui.cta_button', { label: 'string', text: 'string', href: 'string' }),
  make('ui.rich_text', { content: 'string', text: 'string' }),
  make('ui.media_banner', { image: 'string', title: 'string', alt: 'string' }),
  make('ui.badge_chip', { label: 'string', text: 'string' }),
  make('ui.form_embed', { formUid: 'string', title: 'string' }),
  make('ui.reaction_bar', { entityUid: 'string', docId: 'string', likes: 'number' }),
  make('ui.wiki_toc', { title: 'string' }),
  make('ui.comment_list', { entityUid: 'string', postSlug: 'string', title: 'string' }),
  make('ui.wiki_history', { entityUid: 'string', slug: 'string', title: 'string' }),
  make('ui.notification_bell', { title: 'string', handle: 'string' }),
  make('ui.theme_switcher', { title: 'string' }),
  make('ui.author_profile', { handle: 'string', title: 'string' }),
  make('ui.wiki_backlinks', { slug: 'string', title: 'string' }),
  make('ui.community_stats', { title: 'string' }),
  make('ui.trending_feed', { entityUid: 'string', limit: 'number', title: 'string' }),
  make('ui.contributors_grid', { limit: 'number', title: 'string' }),
  make('ui.tag_cloud', { limit: 'number', title: 'string' }),
  make('ui.doc_neighbors', { entityUid: 'string', slug: 'string', title: 'string' }),
  make('ui.activity_feed', { limit: 'number', title: 'string' }),
  make('ui.breadcrumbs_bar', { path: 'string', title: 'string' }),
  make('ui.bookmark_button', { entityUid: 'string', docId: 'string', slug: 'string', docTitle: 'string', label: 'string' }),
  make('ui.markdown_export', { entityUid: 'string', slug: 'string', label: 'string' }),
  make('ui.share_bar', { path: 'string', title: 'string', label: 'string' }),
  make('ui.site_nav', { title: 'string', orientation: 'string' }),
  make('ui.reading_stats', { entityUid: 'string', slug: 'string', title: 'string' }),
  make('ui.callout_box', { variant: 'string', title: 'string', text: 'string' }),
  make('ui.forms_directory', { title: 'string', limit: 'number' }),
  make('ui.form_stats', { uid: 'string', title: 'string' }),
  make('ui.popular_pages', { limit: 'number', title: 'string' }),
  make('ui.product_catalog', { limit: 'number', title: 'string', category: 'string' }),
  make('ui.newsletter_signup', { title: 'string', description: 'string', buttonLabel: 'string' }),
  make('ui.booking_calendar', { serviceSlug: 'string', title: 'string' }),
  make('ui.federated_feed', { connectorId: 'string', limit: 'number', title: 'string' }),
]
const aliases: [string, string][] = [['HorizontalCarousel', 'ui.horizontal_carousel'], ['VisualQueryList', 'core.visual_query'], ['ContentCard', 'ui.content_card'], ['HeroBanner', 'ui.hero_banner'], ['Grid', 'ui.grid_container'], ['Stack', 'ui.stack_container']]
const extras = [make('Slot', { allowedComponents: 'any' }, itemSlots), make('Pattern', {}, itemSlots)]
const byUid = new Map(BUILTIN_COMPONENTS.map((c) => [c.uid, c]))
export const builtinMap = new Map<string, ComponentContract>([...byUid, ...extras.map((c) => [c.uid, c] as const), ...aliases.map(([a, u]) => [a, byUid.get(u)!] as const)])
