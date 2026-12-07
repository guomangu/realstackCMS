const endpoint = (siteSlug) => `/api/v1/admin/sites/${encodeURIComponent(siteSlug)}/notifications`

export function notificationsListCommand({ client, siteSlug, handle, unread = false }) {
  const query = new URLSearchParams()
  if (handle) query.set('handle', handle)
  if (unread) query.set('unread', 'true')
  return client.get(`${endpoint(siteSlug)}${query.size ? `?${query}` : ''}`)
}

export function notificationsReadCommand({ client, siteSlug, handle, id }) {
  return client.post(`${endpoint(siteSlug)}/read`, { ...(handle ? { handle } : {}), ...(id ? { id } : {}) })
}
