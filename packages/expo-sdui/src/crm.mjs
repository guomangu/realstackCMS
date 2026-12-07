export function normalizeNewsletterSignupNode(node = {}) {
  return { ...node, type: 'ui.newsletter_signup', props: { ...(node.props || {}), buttonLabel: node.props?.buttonLabel || 'Subscribe' } }
}
export function buildSubscribePayload(email, name) {
  return { email: String(email || '').trim().toLowerCase(), ...(name ? { name: String(name).trim() } : {}) }
}
