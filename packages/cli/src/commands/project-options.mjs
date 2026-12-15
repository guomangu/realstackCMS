const PRESETS = new Set(['blog', 'ecommerce', 'saas', 'community', 'portfolio', 'directory'])
const SLUG = /^[a-z][a-z0-9-]{0,62}$/

export function projectOptions(args, config) {
  const [directory, ...flags] = args
  if (!directory || directory.startsWith('--')) throw new Error('Dossier projet requis.')
  const values = {}
  for (let i = 0; i < flags.length; i += 2) {
    const key = flags[i]
    const value = flags[i + 1]
    if (!['--slug', '--preset', '--name', '--api-url'].includes(key) || key in values || !value || value.startsWith('--')) {
      throw new Error('Options attendues : --slug, --preset, --name, --api-url.')
    }
    values[key] = value
  }
  const slug = values['--slug'], preset = values['--preset'], name = values['--name']
  if (!SLUG.test(slug ?? '')) throw new Error('Slug invalide : lettres minuscules, chiffres et tirets, 63 caractères maximum.')
  if (!PRESETS.has(preset)) throw new Error('Preset invalide : blog, ecommerce, saas, community, portfolio ou directory.')
  if (name !== undefined && (!name.trim() || name.length > 120 || /[\x00-\x1f]/.test(name))) throw new Error('Nom de site invalide.')
  let url
  try { url = new URL(values['--api-url'] ?? config.baseUrl) } catch { throw new Error('URL API invalide.') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('URL API invalide : origine HTTP(S) sans identifiants, chemin, query ou fragment requise.')
  }
  return { directory, slug, preset, name: name?.trim(), baseUrl: url.origin }
}
