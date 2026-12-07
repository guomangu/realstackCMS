export async function crmCommand({ client, sub, args = [], argValue = (a, f) => a.includes(f) ? a[a.indexOf(f)+1] : undefined }) {
  const site = args[0]; if (!site) throw new Error('siteSlug required')
  if (sub === 'contacts') return client.get(`/crm/${site}/contacts`)
  if (sub === 'campaigns') return client.get(`/crm/${site}/campaigns`)
  if (sub === 'send') return client.post(`/crm/${site}/campaigns/${argValue(args, '--id')}/send`, {})
  throw new Error(`Unknown crm command: ${sub}`)
}
