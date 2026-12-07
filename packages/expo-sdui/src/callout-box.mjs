const safeText = (value, limit = 2000) => typeof value === 'string' ? value.trim().slice(0, limit) : ''

export function normalizeCalloutBoxNode(node = {}) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || ![node.type, node.component, node.name].includes('ui.callout_box')) return null
  const props = node.resolvedProps ?? node.props ?? node
  const variant = ['info', 'tip', 'warning', 'success'].includes(props.variant) ? props.variant : 'info'
  return { type: 'ui.callout_box', variant, title: safeText(props.title), text: safeText(props.text) }
}
