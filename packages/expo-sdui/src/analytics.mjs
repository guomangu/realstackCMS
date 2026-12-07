export function normalizePopularPagesNode(node = {}) {
  return { ...node, type: 'ui.popular_pages', props: { ...(node.props || {}), limit: Math.max(1, Number(node.props?.limit) || 5) } }
}
export function buildAnalyticsCollectPayload(path, options = {}) {
  return { path: String(path || '/'), ...(options.event ? { event: String(options.event) } : {}), ...(options.referrer ? { referrer: String(options.referrer) } : {}) }
}
