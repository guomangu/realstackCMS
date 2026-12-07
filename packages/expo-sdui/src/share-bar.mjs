const safe = (value, fallback = '') => typeof value === 'string' ? value.trim().slice(0, 1000) : fallback

export function normalizeShareBarNode(node = {}, siteSlug = '') {
  if (!node || typeof node !== 'object' || Array.isArray(node) || ![node.type, node.component, node.name].includes('ui.share_bar')) return null
  const props = node.resolvedProps ?? node.props ?? node
  const path = safe(props.path, '/')
  return {
    type: 'ui.share_bar',
    siteSlug: safe(siteSlug),
    path: path.startsWith('/') && !path.startsWith('//') ? path : '/',
    title: safe(props.title, 'Partager') || 'Partager',
    label: safe(props.label),
  }
}
