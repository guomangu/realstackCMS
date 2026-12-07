export function extractMentions(text) {
  if (typeof text !== 'string') return []
  return [...new Set([...text.matchAll(/@([A-Za-z0-9_]+)/g)].map((match) => match[1]))]
}

export function normalizeNotificationBellNode(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return null
  const value = node
  if (![value.type, value.component, value.name].includes('ui.notification_bell') && ![value.type, value.component, value.name].includes('NotificationBell')) return null
  const rest = { ...value }
  delete rest.component; delete rest.name; delete rest.resolvedProps
  const source = value.resolvedProps ?? value.props
  const props = source && typeof source === 'object' && !Array.isArray(source) ? source : {}
  return { ...rest, type: 'NotificationBell', props, children: Array.isArray(value.children) ? value.children : [] }
}
