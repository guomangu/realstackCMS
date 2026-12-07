import { readFile } from 'node:fs/promises'
const endpoint = (site) => `/api/v1/admin/sites/${encodeURIComponent(site)}/theme`
export function themeExportCommand({ client, site }) { return client.get(`${endpoint(site)}/export`) }
export function themeImportCommand({ client, site, theme }) { return client.post(`${endpoint(site)}/import`, theme) }
export function themeModeCommand({ client, site, mode }) {
  if (!['dark', 'dim', 'light'].includes(mode)) throw new Error(`Invalid theme mode: ${mode}. Expected dark, dim, or light.`)
  return client.patch(endpoint(site), { mode })
}
export function themeGetCommand({ client, config, site }) {
  return client.get(endpoint(site ?? config?.siteSlug ?? 'mon-site'))
}
export function themeSetCommand({ client, config, site, options }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const { mode, bg, surface, text, border, accent, bgImage, bgVideo, variables } = options
  const colors = Object.fromEntries(Object.entries({ background: bg, surface, text, border, accent }).filter(([, value]) => value !== undefined))
  const siteVariables = Object.fromEntries(Object.entries({ backgroundImageUrl: bgImage, backgroundVideoUrl: bgVideo }).filter(([, value]) => value !== undefined))
  if (variables) siteVariables.customVars = variables
  const theme = { ...(mode ? { mode } : {}), ...(Object.keys(colors).length ? { colors } : {}), ...(Object.keys(siteVariables).length ? { variables: siteVariables } : {}) }
  return client.patch(endpoint(slug), theme)
}
export async function runThemeCommand({ client, config, sub, args, argValue }) {
  const site = argValue(args, '--site')
  let result
  if (sub === 'get') result = await themeGetCommand({ client, config, site })
  else if (sub === 'export') result = await themeExportCommand({ client, site: args[0] ?? site ?? config?.siteSlug ?? 'mon-site' })
  else if (sub === 'import') result = await themeImportCommand({ client, site: args[0] ?? site ?? config?.siteSlug ?? 'mon-site', theme: JSON.parse(await readFile(args[1], 'utf8')) })
  else if (sub === 'mode') result = await themeModeCommand({ client, site: args[0] ?? site ?? config?.siteSlug ?? 'mon-site', mode: args[1] })
  else if (sub === 'set') {
    const variables = args.flatMap((arg, index) => arg === '--var' && args[index + 1]?.includes('=') ? [args[index + 1]] : []).reduce((all, pair) => {
      const [key, ...parts] = pair.split('='); if (key) all[key] = parts.join('='); return all
    }, {})
    result = await themeSetCommand({ client, config, site, options: { mode: argValue(args, '--mode'), bg: argValue(args, '--bg'), surface: argValue(args, '--surface'), text: argValue(args, '--text'), border: argValue(args, '--border'), accent: argValue(args, '--accent'), bgImage: argValue(args, '--bg-image'), bgVideo: argValue(args, '--bg-video'), variables: Object.keys(variables).length ? variables : undefined } })
  } else throw new Error(`Unknown theme command: ${sub ?? ''}`)
  console.log(JSON.stringify(result, null, 2))
}
