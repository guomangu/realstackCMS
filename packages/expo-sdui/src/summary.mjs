const object = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
const text = (value) => typeof value === 'string' ? value.trim().slice(0, 160) : ''
const integer = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(value)))) : 0

function luminance(hex) {
  if (typeof hex !== 'string' || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex)) return null
  let value = hex.slice(1)
  if (value.length === 3) value = [...value].map((part) => part + part).join('')
  const rgb = value.match(/../g).map((part) => parseInt(part, 16) / 255).map((part) => part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
}

export function contrastRatio(hexA, hexB) {
  const a = luminance(hexA), b = luminance(hexB)
  return a === null || b === null ? 1 : Number(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2))
}

export function normalizeSiteSummary(payload) {
  const source = object(payload), site = object(source.site), theme = object(source.theme), stats = object(source.stats)
  const safeStats = Object.fromEntries(Object.entries(stats).filter(([, value]) => Number.isFinite(Number(value))).map(([key, value]) => [key, integer(value)]))
  const colors = Object.fromEntries(['background', 'text', 'surface', 'accent', 'border'].filter((key) => /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(theme[key] ?? '')).map((key) => [key, theme[key]]))
  const topTags = (Array.isArray(source.topTags) ? source.topTags : []).map((item) => ({ tag: text(item?.tag), count: integer(item?.count) })).filter((item) => item.tag)
  const topContributors = (Array.isArray(source.topContributors) ? source.topContributors : []).map((item) => ({ handle: text(item?.handle), displayName: text(item?.displayName), totalLikes: integer(item?.totalLikes) })).filter((item) => item.handle || item.displayName)
  return { site: { slug: text(site.slug), name: text(site.name) }, theme: { mode: ['dark', 'dim', 'light'].includes(theme.mode) ? theme.mode : 'light', ...colors }, contrastRatio: contrastRatio(colors.text, colors.background), stats: safeStats, topTags, topContributors }
}
