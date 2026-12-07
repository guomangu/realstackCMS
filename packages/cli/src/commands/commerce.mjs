export async function commerceCommand({ client, sub, args = [], argValue = (a, f) => a.includes(f) ? a[a.indexOf(f)+1] : undefined }) {
  const site = args[0]; if (!site) throw new Error('siteSlug required')
  if (sub === 'products') return client.get(`/commerce/${site}/products`)
  if (sub === 'orders') return client.get(`/commerce/${site}/orders`)
  if (sub === 'checkout') return client.post(`/commerce/${site}/checkout`, { cartToken: argValue(args, '--cart'), email: argValue(args, '--email') })
  throw new Error(`Unknown commerce command: ${sub}`)
}
