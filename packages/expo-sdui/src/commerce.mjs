export function normalizeProductCatalogNode(node = {}) {
  return { ...node, type: 'ui.product_catalog', props: { ...(node.props || {}), limit: Math.max(1, Number(node.props?.limit) || 12) } }
}
export function computeCartTotals(items = [], couponPercent = 0) {
  const subtotalCents = items.reduce((sum, item) => sum + Math.max(0, Number(item.priceCents) || 0) * Math.max(0, Number(item.quantity) || 0), 0)
  const discountCents = Math.floor(subtotalCents * Math.min(100, Math.max(0, Number(couponPercent) || 0)) / 100)
  return { subtotalCents, discountCents, totalCents: subtotalCents - discountCents }
}
