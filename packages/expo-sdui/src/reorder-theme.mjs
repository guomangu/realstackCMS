const defaults = {
  dark: { background: '#0b0f19', surface: '#111827', text: '#f9fafb', border: '#273244', accent: '#6366f1' },
  dim: { background: '#202124', surface: '#292a2d', text: '#e8eaed', border: '#3c4043', accent: '#8ab4f8' },
  light: { background: '#ffffff', surface: '#f8fafc', text: '#111827', border: '#d1d5db', accent: '#4f46e5' },
}

export function reorderItems(items, index, delta) {
  if (!Array.isArray(items) || !Number.isInteger(index) || !Number.isInteger(delta)) return items
  const target = index + delta
  if (index < 0 || target < 0 || index >= items.length || target >= items.length) return items
  const result = items.slice()
  ;[result[index], result[target]] = [result[target], result[index]]
  return result
}

export function resolveThemePaletteWithCustom(mode, siteTheme = {}) {
  const selected = defaults[mode] ? mode : defaults.dark ? 'dark' : 'light'
  const colors = siteTheme?.colors && typeof siteTheme.colors === 'object' ? siteTheme.colors : {}
  const palette = { ...defaults[selected] }
  for (const key of Object.keys(palette)) {
    const value = siteTheme?.[key] ?? colors[key]
    if (typeof value === 'string') palette[key] = value
  }
  return palette
}
