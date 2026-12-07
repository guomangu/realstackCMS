const sitePath = (slug) => `/api/v1/admin/sites/${encodeURIComponent(slug)}`

export function sitesCloneCommand({ client, srcSlug, targetSlug, name, includeContent = true }) {
  return client.post(`${sitePath(srcSlug)}/clone`, { slug: targetSlug, ...(name ? { name } : {}), includeContent })
}

export function usersRoleCommand({ client, siteSlug, userId, roleSlug }) {
  return client.patch(`${sitePath(siteSlug)}/end-users/${encodeURIComponent(userId)}/role`, { roleSlug })
}
export function usersMeCommand({ client, siteSlug, token, username }) {
  const path = `/api/v1/public/${encodeURIComponent(siteSlug)}/auth/me`
  const options = { headers: { Authorization: `Bearer ${token}` } }
  return username ? client.patch(path, { username }, options) : client.get(path, options)
}
export function usersPasswordCommand({ client, siteSlug, token, currentPassword, newPassword }) {
  return client.patch(`/api/v1/public/${encodeURIComponent(siteSlug)}/auth/password`, { currentPassword, newPassword }, { headers: { Authorization: `Bearer ${token}` } })
}

export function runSitesUsersCommand({ client, command, args }) {
  const flag = (name) => { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1] }
  const positional = args.filter((arg, index) => !arg.startsWith('--') && !['--name'].includes(args[index - 1]))
  if (command === 'sites' && positional[0] === 'clone') return sitesCloneCommand({ client, srcSlug: positional[1], targetSlug: positional[2], name: flag('--name'), includeContent: !args.includes('--no-content') })
  if (command === 'users' && positional[0] === 'role') return usersRoleCommand({ client, siteSlug: positional[1], userId: positional[2], roleSlug: positional[3] })
  if (command === 'users' && positional[0] === 'me') return usersMeCommand({ client, siteSlug: positional[1], token: flag('--token'), username: flag('--username') })
  if (command === 'users' && positional[0] === 'password') return usersPasswordCommand({ client, siteSlug: positional[1], token: flag('--token'), currentPassword: flag('--current'), newPassword: flag('--next') })
  throw new Error('Unsupported sites/users command')
}
