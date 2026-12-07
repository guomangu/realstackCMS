const text = (value, fallback = '') => typeof value === 'string' ? value.trim().slice(0, 300) : fallback
const href = (value) => typeof value === 'string' && (/^\/(?!\/)/.test(value.trim()) || /^https:\/\//i.test(value.trim())) ? value.trim() : '#'

export function normalizeSiteNavNode(node = {}, items = []) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || ![node.type, node.component, node.name].includes('ui.site_nav')) return null
  const props = node.resolvedProps ?? node.props ?? {}
  return {
    type: 'ui.site_nav',
    title: text(props.title, 'Navigation') || 'Navigation',
    orientation: ['horizontal', 'vertical'].includes(props.orientation) ? props.orientation : 'horizontal',
    items: (Array.isArray(items) ? items : []).filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({ label: text(item.label ?? item.title), href: href(item.href ?? item.path) })).filter((item) => item.label),
  }
}
