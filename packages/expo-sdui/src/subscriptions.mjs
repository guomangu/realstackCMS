export const normalizePricingTableNode=(n={})=>({...n,type:'ui.pricing_table',props:{...(n.props||{})}})
export const formatPrice=(cents,currency='EUR')=>`${(Math.max(0,Number(cents)||0)/100).toFixed(2)} ${currency}`
