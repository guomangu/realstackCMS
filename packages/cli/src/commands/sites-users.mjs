const sitePath = (slug) => `/api/v1/admin/sites/${encodeURIComponent(slug)}`

export function sitesCloneCommand({ client, srcSlug, targetSlug, name, includeContent = true }) {
  return client.post(`${sitePath(srcSlug)}/clone`, { slug: targetSlug, ...(name ? { name } : {}), includeContent })
}

export function usersRoleCommand({ client, siteSlug, userId, roleSlug }) {
  return client.patch(`${sitePath(siteSlug)}/end-users/${encodeURIComponent(userId)}/role`, { roleSlug })
}

export function runSitesUsersCommand({ client, command, args }) {
  const flag = (name) => { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1] }
  const positional = args.filter((arg, index) => !arg.startsWith('--') && !['--name'].includes(args[index - 1]))
  if (command === 'sites' && positional[0] === 'clone') return sitesCloneCommand({ client, srcSlug: positional[1], targetSlug: positional[2], name: flag('--name'), includeContent: !args.includes('--no-content') })
  if (command === 'users' && positional[0] === 'role') return usersRoleCommand({ client, siteSlug: positional[1], userId: positional[2], roleSlug: positional[3] })
  throw new Error('Unsupported sites/users command')
}
